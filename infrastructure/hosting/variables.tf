# ─────────────────────────────────────────────────────────────────────────────
# variables.tf — Parámetros configurables del hosting estático
#
# Todos los valores por defecto se pueden sobreescribir en terraform.tfvars.
# ─────────────────────────────────────────────────────────────────────────────

variable "aws_region" {
  description = "Región AWS donde se crea el bucket S3. CloudFront es global."
  type        = string
  default     = "us-east-1"
}

variable "aws_profile" {
  description = "Perfil de AWS CLI a usar para autenticación."
  type        = string
  default     = "stay"
}

variable "project_name" {
  description = "Nombre corto del proyecto, usado como prefijo en los recursos."
  type        = string
  default     = "kll"
}

variable "bucket_name" {
  description = <<-EOT
    Nombre del bucket S3. Debe ser único globalmente.
    Si se deja vacío, se genera automáticamente como "<project_name>-<account_id>".
  EOT
  type        = string
  default     = ""
}

variable "default_root_object" {
  description = "Documento raíz que sirve CloudFront en la ruta /."
  type        = string
  default     = "index.html"
}

variable "error_page" {
  description = "Página a servir para errores 404 (SSG con rutas client-side)."
  type        = string
  default     = "/404.html"
}

variable "price_class" {
  description = <<-EOT
    Clase de precio de CloudFront (determina las edge locations usadas):
      PriceClass_100 → solo EE. UU. y Europa (más barato)
      PriceClass_200 → + Asia y Latinoamérica
      PriceClass_All → todos los edge locations
  EOT
  type    = string
  default = "PriceClass_100"

  validation {
    condition     = contains(["PriceClass_100", "PriceClass_200", "PriceClass_All"], var.price_class)
    error_message = "price_class debe ser PriceClass_100, PriceClass_200 o PriceClass_All."
  }
}

variable "tags" {
  description = "Mapa de tags aplicados a todos los recursos creados."
  type        = map(string)
  default = {
    Project     = "kubernetes-learning-lab"
    Environment = "production"
    ManagedBy   = "terraform"
  }
}
