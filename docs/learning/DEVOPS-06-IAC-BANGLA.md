# Infrastructure as Code — Terraform (Bangla)

> Server, network, DB — সব code এ define। Version control এ থাকে।

## কেন

Manual click করে server বানালে:
- Reproduce করা কঠিন
- Disaster recovery slow
- "কে কী change করল" track নেই

IaC এ:
- Code = single source of truth
- `terraform apply` দিয়ে exact same setup
- Review এ change দেখা যায়

## Tools

| Tool | কোথায় |
|---|---|
| **Terraform** | multi-cloud, popular |
| **Pulumi** | TypeScript/C# এ লেখা |
| **CloudFormation** | AWS only |
| **Bicep / ARM** | Azure only |
| **Ansible** | configuration management |

## Terraform basics

`main.tf`:
```hcl
terraform {
  required_providers {
    azurerm = { source = "hashicorp/azurerm" }
  }
}

provider "azurerm" {
  features {}
}

resource "azurerm_resource_group" "hms" {
  name     = "hms-prod"
  location = "Southeast Asia"
}

resource "azurerm_app_service_plan" "hms" {
  name                = "hms-plan"
  resource_group_name = azurerm_resource_group.hms.name
  location            = azurerm_resource_group.hms.location
  kind                = "Linux"
  sku { tier = "Standard", size = "S1" }
}
```

## Commands

```bash
terraform init        # provider download
terraform plan        # কী change হবে preview
terraform apply       # actually do it
terraform destroy     # সব delete
```

## State

`terraform.tfstate` — কোন resource এখন আছে track। Local এ রাখো না — remote backend এ:

```hcl
terraform {
  backend "azurerm" {
    storage_account_name = "tfstate"
    container_name       = "state"
    key                  = "hms.terraform.tfstate"
  }
}
```

## Variables

```hcl
variable "env" {
  type    = string
  default = "dev"
}

resource "azurerm_resource_group" "x" {
  name = "hms-${var.env}"
}
```

```bash
terraform apply -var="env=prod"
```

## Modules

Reusable block:
```hcl
module "web" {
  source = "./modules/webapp"
  name   = "hms-${var.env}"
  sku    = "S1"
}
```

## Workspaces

একই code, multiple environment:
```bash
terraform workspace new dev
terraform workspace new prod
terraform workspace select dev
```

## Drift

কেউ console থেকে manual change করলে — code আর reality আলাদা হয়ে যায়। `terraform plan` detect করে।

## Ansible (vs Terraform)

Terraform: infrastructure provision (server বানানো)
Ansible: configuration (server এ software install/config)

দুইটা complement।

## Common mistake

- State git এ commit — secret leak + concurrent edit conflict
- Manual change console এ — drift
- No `plan` before `apply` — accident
- Single .tf file giant — split by resource
- Hard-coded secret — vault/env var

## পরবর্তী

- [DEVOPS-07-MONITORING-BANGLA.md](DEVOPS-07-MONITORING-BANGLA.md)
