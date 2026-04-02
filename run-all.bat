@echo off
echo Starting all microservices and frontend...

start "Product Service" cmd /k "cd backend\microservices\product-service && npm run dev"
start "Cart Service" cmd /k "cd backend\microservices\cart-service && npm run dev"
start "API Gateway" cmd /k "cd backend\microservices\api-gateway && npm run dev"
start "Frontend" cmd /k "cd frontend && npm start"

echo All services have been launched in separate windows!
