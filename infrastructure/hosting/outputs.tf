# ─────────────────────────────────────────────────────────────────────────────
# outputs.tf — Valores exportados tras el apply
# ─────────────────────────────────────────────────────────────────────────────

output "bucket_name" {
  description = "Nombre del bucket S3 que almacena el sitio estático."
  value       = aws_s3_bucket.site.bucket
}

output "bucket_arn" {
  description = "ARN del bucket S3."
  value       = aws_s3_bucket.site.arn
}

output "cloudfront_distribution_id" {
  description = "ID de la distribución CloudFront. Necesario para invalidar la caché."
  value       = aws_cloudfront_distribution.site.id
}

output "cloudfront_domain" {
  description = "URL pública del sitio servido por CloudFront (*.cloudfront.net)."
  value       = "https://${aws_cloudfront_distribution.site.domain_name}"
}

output "cloudfront_arn" {
  description = "ARN de la distribución CloudFront."
  value       = aws_cloudfront_distribution.site.arn
}

output "deploy_command" {
  description = "Comando para subir el build de Astro al bucket S3."
  value       = "aws s3 sync dist/ s3://${aws_s3_bucket.site.bucket} --delete --profile ${var.aws_profile}"
}

output "invalidate_command" {
  description = "Comando para invalidar la caché de CloudFront tras un deploy."
  value       = "aws cloudfront create-invalidation --distribution-id ${aws_cloudfront_distribution.site.id} --paths '/*' --profile ${var.aws_profile}"
}
