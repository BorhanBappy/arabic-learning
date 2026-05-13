# Cloud Basics — Azure / AWS (Bangla)

> ডেটা সেন্টার rent করার model।

## Service models

| Model | উদাহরণ | কে manage |
|---|---|---|
| **IaaS** | VM | OS + app তুমি |
| **PaaS** | App Service, Heroku | শুধু app code তুমি |
| **SaaS** | Gmail, Office365 | সব provider |
| **FaaS / Serverless** | Lambda, Functions | শুধু function |

## Azure মূল services (HMS context)

| Service | কাজ |
|---|---|
| App Service | Web app host |
| Azure SQL | Managed SQL Server |
| Storage Account | Blob/File storage |
| Key Vault | Secret management |
| Container Registry (ACR) | Docker images |
| AKS | Managed Kubernetes |
| Application Insights | APM |
| Front Door | CDN + WAF |
| Service Bus | Queue/topic |
| Active Directory | identity |

## AWS equivalents

| Azure | AWS |
|---|---|
| App Service | Elastic Beanstalk |
| Azure SQL | RDS |
| Blob | S3 |
| Key Vault | Secrets Manager |
| ACR | ECR |
| AKS | EKS |
| App Insights | CloudWatch |
| Front Door | CloudFront |
| Service Bus | SQS/SNS |
| AD | IAM |

## Regions & zones

- **Region** = geographic location (East US, Southeast Asia)
- **Availability Zone** = region এর ভিতরে আলাদা data center

High availability এর জন্য multi-AZ deploy।

## Cost — যা ধাক্কা দেয়

- Egress traffic (out of cloud)
- 24/7 চলা dev VM (off করতে ভুলো না)
- "Premium" tier accidentally (S1 → P1V3)
- Unused public IP — hourly bill

> Cost alert set করো প্রথম দিনেই।

## CLI

```bash
# Azure
az login
az group list
az webapp restart -g hms -n hms-web

# AWS
aws s3 ls
aws ec2 describe-instances
```

## Identity

| Concept | Azure | AWS |
|---|---|---|
| User | AD user | IAM user |
| Role | RBAC role | IAM role |
| Service identity | Managed Identity | IAM role (EC2/Lambda) |

> Service-to-service e password রাখো না — managed identity use করো।

## Networking

- VNet/VPC — virtual network
- NSG/SG — firewall rule
- Load balancer — distribute traffic
- Private endpoint — internal access only

## Common mistake

- Public DB exposed to internet — restrict to VNet
- Root account daily use — separate IAM user
- No tag — resource কার বুঝতে পারবা না
- One subscription/account — env mix
- Forgot to delete test resource — bill 💸

## পরবর্তী

- [DEVOPS-09-NETWORKING-BANGLA.md](DEVOPS-09-NETWORKING-BANGLA.md)
