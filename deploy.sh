#!/bin/bash

set -e

echo "🚀 Iniciando despliegue Carnaval 2026..."

# ==============================
# VARIABLES (AJUSTA SI NECESITAS)
# ==============================

RG="RG-Carnaval-2026"
ACR="acrcarnaval2026"
API_APP="api-carnaval-2026"
IMAGE="api-evaluacioncarnaval"
TAG=$(date +%Y%m%d%H%M)
SWA="swa-carnaval-admin-2026"

# ==============================
# LOGIN AZURE (si no estás logueado)
# ==============================

az account show > /dev/null 2>&1 || az login

# ==============================
# 1️⃣ BUILD + PUSH API
# ==============================

echo "📦 Construyendo imagen Docker API..."
cd api-evaluacioncarnaval

docker build -t ${ACR}.azurecr.io/${IMAGE}:${TAG} .
docker push ${ACR}.azurecr.io/${IMAGE}:${TAG}

echo "🔄 Actualizando App Service con nueva imagen..."

az webapp config container set \
  -g $RG \
  -n $API_APP \
  --docker-custom-image-name ${ACR}.azurecr.io/${IMAGE}:${TAG}

echo "♻️ Reiniciando API..."
az webapp restart -g $RG -n $API_APP

cd ..

# ==============================
# 2️⃣ BUILD + DEPLOY ADMIN
# ==============================

echo "🏗️ Construyendo Admin Frontend..."
cd admin-frontend

npm ci
npm run build

echo "🔑 Obteniendo token SWA..."
TOKEN=$(az staticwebapp secrets list -n $SWA -g $RG --query "properties.apiKey" -o tsv)

echo "🌍 Desplegando Admin..."
swa deploy ./dist --deployment-token $TOKEN

cd ..

echo "✅ Despliegue completado correctamente!"
echo "----------------------------------------"
echo "API URL: https://${API_APP}.azurewebsites.net"
echo "Admin URL:"
az staticwebapp show -n $SWA -g $RG --query defaultHostname -o tsv