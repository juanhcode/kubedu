# ─────────────────────────────────────────────────────────────────────────────
# main.tf — Hosting estático: S3 (origen privado) + CloudFront (CDN)
#
# Arquitectura:
#   Astro build (dist/) → S3 bucket (privado)
#                        ↕  Origin Access Control (OAC)
#                        CloudFront distribution → internet
#
# El bucket NO es público. Solo CloudFront puede leer objetos via OAC.
# Esto sigue las prácticas de seguridad actuales de AWS (OAC reemplaza OAI).
#
# Requisitos: 21.1, 21.3, 21.4.
# ─────────────────────────────────────────────────────────────────────────────

terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region  = var.aws_region
  profile = var.aws_profile
}

# ─── Datos de cuenta ─────────────────────────────────────────────────────────

# Identidad de la cuenta AWS actual (para construir el nombre del bucket
# si no se especifica explícitamente).
data "aws_caller_identity" "current" {}

locals {
  # Nombre del bucket: usa var.bucket_name si se proporcionó; si no,
  # genera uno único combinando project_name + account_id.
  bucket_name = var.bucket_name != "" ? var.bucket_name : "${var.project_name}-${data.aws_caller_identity.current.account_id}"
}

# ─── Bucket S3 ───────────────────────────────────────────────────────────────

# Bucket privado que almacena el sitio estático generado por `astro build`.
# El acceso público está bloqueado; solo CloudFront puede leer objetos.
resource "aws_s3_bucket" "site" {
  bucket = local.bucket_name
  tags   = merge(var.tags, { Name = "kll-site" })
}

# Bloquear todo acceso público al bucket. CloudFront usa OAC para leer
# objetos sin necesitar acceso público.
resource "aws_s3_bucket_public_access_block" "site" {
  bucket = aws_s3_bucket.site.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Deshabilitar el ACL por defecto del bucket (no se usan ACLs, solo políticas).
resource "aws_s3_bucket_ownership_controls" "site" {
  bucket = aws_s3_bucket.site.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

# ─── CloudFront Origin Access Control (OAC) ──────────────────────────────────

# OAC firmado: CloudFront usa SigV4 para autenticarse ante S3, eliminando la
# necesidad de hacer el bucket público. Es el mecanismo recomendado por AWS
# (reemplaza al antiguo Origin Access Identity).
resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "${var.project_name}-oac"
  description                       = "OAC para el sitio estático de Kubernetes Learning Lab"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}


# ─── CloudFront Function: reescritura de rutas (URL rewrite) ─────────────────

# Astro genera /projects/index.html pero el navegador pide /projects.
# S3 no resuelve directorios, así que CloudFront devuelve 403/404.
# Esta función reescribe la URI en el edge antes de consultar S3.
resource "aws_cloudfront_function" "url_rewrite" {
  name    = "${var.project_name}-url-rewrite"
  runtime = "cloudfront-js-2.0"
  publish = true
  comment = "Reescribe /ruta a /ruta/index.html para el SSG de Astro"

  code = <<-JS
    async function handler(event) {
      const request = event.request;
      const uri = request.uri;
      if (uri.match(/\.[a-zA-Z0-9]+$/)) {
        return request;
      }
      request.uri = uri.replace(/\/$/, '') + '/index.html';
      return request;
    }
  JS
}

# ─── CloudFront Distribution ──────────────────────────────────────────────────

# Distribución CloudFront que actúa como CDN y único punto de acceso público
# al sitio estático. Sirve desde las edge locations de la PriceClass elegida.
resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = var.default_root_object
  price_class         = var.price_class
  comment             = "Kubernetes Learning Lab — sitio estático"
  tags                = merge(var.tags, { Name = "kll-cdn" })

  # ── Origen: el bucket S3 privado ──────────────────────────────────────────
  origin {
    # domain_name usa el regional endpoint de S3, requerido por OAC.
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_id                = "s3-${local.bucket_name}"
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  # ── Comportamiento de caché por defecto ───────────────────────────────────
  default_cache_behavior {
    target_origin_id       = "s3-${local.bucket_name}"
    viewer_protocol_policy = "redirect-to-https"  # HTTP → HTTPS automático
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true  # Gzip/Brotli en edge para mejor rendimiento

    # CachingOptimized: política gestionada de AWS. Ideal para activos
    # estáticos: TTL largo, sin forwarding de headers ni cookies.
    cache_policy_id = "658327ea-f89d-4fab-a63d-7e88639e58f6"

    # CorS3Origin: política gestionada de AWS para CORS con S3.
    origin_request_policy_id = "88a5eaf4-2fd4-4709-b370-b4c650ea3fcf"

    # Función que reescribe /ruta → /ruta/index.html en el viewer-request.
    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.url_rewrite.arn
    }
  }

  # ── Respuesta ante errores (SPA/SSG con rutas dinámicas) ─────────────────
  # Astro genera un 404.html; CloudFront lo sirve cuando S3 devuelve 403/404.
  custom_error_response {
    error_code            = 403
    response_code         = 404
    response_page_path    = var.error_page
    error_caching_min_ttl = 10
  }

  custom_error_response {
    error_code            = 404
    response_code         = 404
    response_page_path    = var.error_page
    error_caching_min_ttl = 10
  }

  # ── Restricciones geográficas ─────────────────────────────────────────────
  restrictions {
    geo_restriction {
      restriction_type = "none"  # Sin restricciones geográficas
    }
  }

  # ── Certificado SSL ───────────────────────────────────────────────────────
  # Usa el certificado gestionado por CloudFront (*.cloudfront.net).
  # Para un dominio propio, sustituir por un certificado ACM en us-east-1.
  viewer_certificate {
    cloudfront_default_certificate = true
    minimum_protocol_version       = "TLSv1.2_2021"
    ssl_support_method             = "sni-only"
  }
}

# ─── Política del bucket: permitir acceso solo desde CloudFront via OAC ──────

# Esta política delega la autorización en el OAC de CloudFront.
# Ningún otro cliente puede leer los objetos del bucket directamente.
data "aws_iam_policy_document" "cloudfront_oac_access" {
  statement {
    sid     = "AllowCloudFrontServicePrincipal"
    effect  = "Allow"
    actions = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.site.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "site" {
  bucket = aws_s3_bucket.site.id
  policy = data.aws_iam_policy_document.cloudfront_oac_access.json

  # La política de bucket requiere que el public_access_block esté configurado.
  depends_on = [aws_s3_bucket_public_access_block.site]
}
