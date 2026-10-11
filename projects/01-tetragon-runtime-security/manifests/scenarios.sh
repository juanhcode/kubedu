#!/bin/sh
# =============================================================================
# scenarios.sh — Escenarios de la Demo_Application runtime-security-demo
# =============================================================================
# Implementa los OCHO escenarios de runtime security, cada uno ejecutable de
# forma INDEPENDIENTE (Requisito 17.1). Cada escenario imprime una confirmación
# observable de INICIO y de FIN (Requisito 17.2) y produce al menos un evento
# observable por Tetragon (Requisito 17.3).
#
# Uso:
#   scenarios.sh <n>        # ejecuta el escenario n (1..8)
#   scenarios.sh all        # ejecuta los ocho en secuencia
#   scenarios.sh list       # lista los escenarios disponibles
#
# Normalmente se invoca vía kubectl exec, por ejemplo:
#   kubectl exec deploy/runtime-security-demo -- /opt/demo/scenarios.sh 5
#
# -----------------------------------------------------------------------------
# CORRECCIÓN TÉCNICA — ¿qué observa Tetragon y cuándo? (Requisito 18.1)
# -----------------------------------------------------------------------------
# Tetragon reporta `process_exec` y `process_exit` POR DEFECTO (sin política).
# La observación de ACCESO A FICHEROS y de RED NO ocurre por defecto: requiere
# una TracingPolicy explícita (matchBinaries / matchArgs sobre /etc/passwd,
# hooks de red, etc.). Por eso cada escenario documenta, en su cabecera, si su
# evento se ve POR DEFECTO o si REQUIERE una TracingPolicy.
#
#   Escenario 1 (ls)            -> process_exec/process_exit   | POR DEFECTO
#   Escenario 2 (/bin/sh)       -> process_exec                | POR DEFECTO
#   Escenario 3 (curl)          -> process_exec + evento red   | exec POR DEFECTO / red REQUIERE policy
#   Escenario 4 (cat fichero)   -> acceso a fichero            | REQUIERE TracingPolicy (file)
#   Escenario 5 (/etc/passwd)   -> acceso a fichero (matchArgs)| REQUIERE TracingPolicy (file)
#   Escenario 6 (touch)         -> escritura de fichero        | REQUIERE TracingPolicy (file)
#   Escenario 7 (conexión red)  -> evento de red (connect)     | REQUIERE TracingPolicy (network)
#   Escenario 8 (binario raro)  -> process_exec                | POR DEFECTO
# =============================================================================

set -u

# Impresión homogénea de inicio/fin para que la confirmación sea observable
# tanto en los logs del contenedor como en la salida de kubectl exec.
start() {
  echo "=========================================================="
  echo ">>> [START] Escenario $1: $2"
  echo "=========================================================="
}

end() {
  echo "----------------------------------------------------------"
  echo "<<< [END]   Escenario $1 completado"
  echo "----------------------------------------------------------"
  echo ""
}

# -----------------------------------------------------------------------------
# Escenario 1: Ejecutar un proceso (ls)
# Evento Tetragon: process_exec / process_exit  —  POR DEFECTO (sin policy)
# -----------------------------------------------------------------------------
scenario_1() {
  start 1 "Ejecutar un proceso (ls) -> process_exec/process_exit [POR DEFECTO]"
  echo "Ejecutando: ls -la /"
  ls -la /
  end 1
}

# -----------------------------------------------------------------------------
# Escenario 2: Ejecutar una shell /bin/sh
# Evento Tetragon: process_exec (binario /bin/sh)  —  POR DEFECTO (sin policy)
# -----------------------------------------------------------------------------
scenario_2() {
  start 2 "Ejecutar una shell /bin/sh -> process_exec (/bin/sh) [POR DEFECTO]"
  echo "Lanzando /bin/sh que imprime su propio binario y termina..."
  # Un /bin/sh hijo real: genera un process_exec con binario /bin/sh.
  /bin/sh -c 'echo "Soy una shell /bin/sh (PID $$), binario: $0"'
  end 2
}

# -----------------------------------------------------------------------------
# Escenario 3: Ejecutar curl <url>
# Evento Tetragon:
#   - process_exec (binario curl)   -> POR DEFECTO (sin policy)
#   - evento de red (connect)       -> REQUIERE TracingPolicy (network)
# -----------------------------------------------------------------------------
scenario_3() {
  URL="${DEMO_URL:-http://example.com}"
  start 3 "Ejecutar curl $URL -> process_exec [POR DEFECTO] + evento de red [REQUIERE policy]"
  echo "NOTA: el process_exec de curl se ve sin policy; el evento de red (connect)"
  echo "      sólo se observa con una TracingPolicy de red aplicada."
  echo "Ejecutando: curl -sS -o /dev/null -w 'HTTP %{http_code}\\n' --max-time 10 $URL"
  if command -v curl >/dev/null 2>&1; then
    curl -sS -o /dev/null -w 'HTTP %{http_code}\n' --max-time 10 "$URL" \
      || echo "curl terminó con error (sin salida de red / sin conectividad); el process_exec se registró igualmente."
  else
    echo "curl no está disponible en esta imagen; instala curl o usa la imagen recomendada (nicolaka/netshoot)."
  fi
  end 3
}

# -----------------------------------------------------------------------------
# Escenario 4: Leer un fichero (cat <archivo>)
# Evento Tetragon: acceso a fichero  —  REQUIERE TracingPolicy (file)
# -----------------------------------------------------------------------------
scenario_4() {
  FILE="${DEMO_FILE:-/opt/demo/demo-file.txt}"
  start 4 "Leer un fichero (cat $FILE) -> acceso a fichero [REQUIERE TracingPolicy file]"
  echo "NOTA: Tetragon NO reporta accesos a fichero por defecto; necesitas una"
  echo "      TracingPolicy de fichero aplicada para observar este evento."
  # Nos aseguramos de que el fichero exista para que el cat sea un acceso real.
  if [ ! -f "$FILE" ]; then
    echo "contenido de demostración para el escenario 4" > "$FILE" 2>/dev/null \
      || FILE=/etc/hostname
  fi
  echo "Ejecutando: cat $FILE"
  cat "$FILE"
  end 4
}

# -----------------------------------------------------------------------------
# Escenario 5: Acceder a /etc/passwd (cat /etc/passwd)
# Evento Tetragon: acceso a fichero (matchArgs sobre /etc/passwd)
#                  —  REQUIERE TracingPolicy (file)
# -----------------------------------------------------------------------------
scenario_5() {
  start 5 "Acceder a /etc/passwd (cat /etc/passwd) -> acceso a fichero (matchArgs) [REQUIERE TracingPolicy file]"
  echo "NOTA: este es el caso típico de detección por path concreto: una"
  echo "      TracingPolicy con matchArgs apuntando a /etc/passwd lo observa."
  echo "Ejecutando: cat /etc/passwd"
  cat /etc/passwd
  end 5
}

# -----------------------------------------------------------------------------
# Escenario 6: Crear un fichero (touch <archivo>)
# Evento Tetragon: acceso/escritura de fichero  —  REQUIERE TracingPolicy (file)
# -----------------------------------------------------------------------------
scenario_6() {
  FILE="${DEMO_NEW_FILE:-/tmp/runtime-security-demo-$(date +%s).txt}"
  start 6 "Crear un fichero (touch $FILE) -> escritura de fichero [REQUIERE TracingPolicy file]"
  echo "NOTA: la creación/escritura de fichero sólo es observable con una"
  echo "      TracingPolicy de fichero (hooks de escritura/apertura) aplicada."
  echo "Ejecutando: touch $FILE"
  touch "$FILE"
  echo "Fichero creado:"
  ls -l "$FILE"
  end 6
}

# -----------------------------------------------------------------------------
# Escenario 7: Conexión de red (abrir un socket a un host)
# Evento Tetragon: evento de red (connect)  —  REQUIERE TracingPolicy (network)
# -----------------------------------------------------------------------------
scenario_7() {
  HOST="${DEMO_HOST:-example.com}"
  PORT="${DEMO_PORT:-80}"
  start 7 "Conexión de red (socket a $HOST:$PORT) -> evento de red connect [REQUIERE TracingPolicy network]"
  echo "NOTA: Tetragon NO reporta conexiones de red por defecto; necesitas una"
  echo "      TracingPolicy de red aplicada para observar el connect()."
  echo "Abriendo socket TCP a $HOST:$PORT ..."
  if command -v nc >/dev/null 2>&1; then
    # -w: timeout; -z: sólo escanear (abrir y cerrar) sin enviar datos.
    nc -w 5 -z "$HOST" "$PORT" \
      && echo "Socket a $HOST:$PORT abierto correctamente (connect realizado)." \
      || echo "No se pudo conectar a $HOST:$PORT (sin conectividad); el intento de connect() se produjo igualmente."
  elif command -v curl >/dev/null 2>&1; then
    echo "nc no disponible; usando curl como alternativa para generar el connect()."
    curl -sS -o /dev/null --max-time 10 "http://$HOST:$PORT/" \
      || echo "curl no pudo completar la conexión; el connect() se intentó igualmente."
  else
    echo "Ni nc ni curl disponibles; usa la imagen recomendada (nicolaka/netshoot)."
  fi
  end 7
}

# -----------------------------------------------------------------------------
# Escenario 8: Binario inesperado (ejecutar un binario atípico)
# Evento Tetragon: process_exec  —  POR DEFECTO (sin policy)
# (El enforcement/bloqueo de binarios inesperados SÍ requiere TracingPolicy.)
# -----------------------------------------------------------------------------
scenario_8() {
  start 8 "Binario inesperado -> process_exec [POR DEFECTO; el bloqueo requiere policy]"
  echo "NOTA: el process_exec de un binario atípico se ve sin policy. Detectar"
  echo "      'lo inesperado' o BLOQUEARLO sí requiere una TracingPolicy."
  # Elegimos un binario poco habitual en una app de negocio: una shell/intérprete
  # que no debería ejecutarse en producción (p. ej. nc, o nslookup).
  if command -v nslookup >/dev/null 2>&1; then
    echo "Ejecutando binario atípico: nslookup example.com"
    nslookup example.com 2>&1 | head -n 5 || true
  elif command -v nc >/dev/null 2>&1; then
    echo "Ejecutando binario atípico: nc -h"
    nc -h 2>&1 | head -n 3 || true
  else
    echo "Ejecutando binario atípico: id"
    id
  fi
  end 8
}

usage() {
  cat <<'EOF'
Uso: scenarios.sh <n|all|list>

Escenarios disponibles:
  1  Ejecutar un proceso (ls)              -> process_exec/process_exit  [POR DEFECTO]
  2  Ejecutar una shell /bin/sh            -> process_exec               [POR DEFECTO]
  3  Ejecutar curl <url>                   -> process_exec + red         [exec POR DEFECTO / red REQUIERE policy]
  4  Leer un fichero (cat <archivo>)       -> acceso a fichero           [REQUIERE TracingPolicy file]
  5  Acceder a /etc/passwd                 -> acceso a fichero (matchArgs)[REQUIERE TracingPolicy file]
  6  Crear un fichero (touch <archivo>)    -> escritura de fichero       [REQUIERE TracingPolicy file]
  7  Conexión de red (socket a un host)    -> evento de red (connect)    [REQUIERE TracingPolicy network]
  8  Binario inesperado                    -> process_exec               [POR DEFECTO]

  all   Ejecuta los ocho escenarios en secuencia.
  list  Muestra esta lista.

Ejemplo:
  kubectl exec deploy/runtime-security-demo -- /opt/demo/scenarios.sh 5
EOF
}

main() {
  if [ "$#" -lt 1 ]; then
    usage
    exit 2
  fi
  case "$1" in
    1) scenario_1 ;;
    2) scenario_2 ;;
    3) scenario_3 ;;
    4) scenario_4 ;;
    5) scenario_5 ;;
    6) scenario_6 ;;
    7) scenario_7 ;;
    8) scenario_8 ;;
    all)
      scenario_1; scenario_2; scenario_3; scenario_4
      scenario_5; scenario_6; scenario_7; scenario_8
      ;;
    list|-h|--help|help) usage ;;
    *)
      echo "Escenario desconocido: '$1'" >&2
      usage
      exit 2
      ;;
  esac
}

main "$@"
