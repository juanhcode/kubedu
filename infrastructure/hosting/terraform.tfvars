# ─────────────────────────────────────────────────────────────────────────────
# terraform.tfvars — Valores concretos para el entorno de producción
# ─────────────────────────────────────────────────────────────────────────────

aws_region  = "us-east-1"
aws_profile = "stay"
project_name = "kll"

# Nombre del bucket (debe ser único globalmente).
# Si lo dejas vacío, se genera automáticamente como "kll-<account_id>".
bucket_name = ""

# Edge locations de EE. UU. + Europa (más económico para empezar).
price_class = "PriceClass_100"

tags = {
  Project     = "kubernetes-learning-lab"
  Environment = "production"
  ManagedBy   = "terraform"
}
