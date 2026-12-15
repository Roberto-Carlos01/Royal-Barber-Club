# Despliegue en Kubernetes — Royal Barber Club

Esta carpeta contiene los manifiestos YAML para ejecutar toda la arquitectura (**PostgreSQL 16**, **Mailpit**, **Backend NestJS** y **Frontend React + Nginx**) en un clúster de Kubernetes (Docker Desktop Kubernetes, Minikube o `kind`).

## Orden de archivos

| Archivo | Recurso | Propósito |
|---|---|---|
| `00-namespace.yaml` | `Namespace` | Aísla todos los recursos en `royal-barber` |
| `01-configmap.yaml` | `ConfigMap` | Variables de entorno no sensibles |
| `02-secret.yaml` | `Secret` | Credenciales de BD, secretos JWT y usuario administrador |
| `03-postgres.yaml` | `PVC` + `Deployment` + `Service` | Base de datos persistente PostgreSQL 16 |
| `04-mailpit.yaml` | `Deployment` + `Service` | Servidor SMTP de desarrollo para correos |
| `05-backend.yaml` | `PVC` + `Deployment` + `Service` | API NestJS con `readinessProbe` y `livenessProbe` |
| `05b-job-semillas.yaml` | `Job` | Ejecuta migraciones y carga datos semilla |
| `06-frontend.yaml` | `Deployment` (2 réplicas) + `Service` (`NodePort 30080`) | Portal y panel administrativo servidos con Nginx |
| `07-ingress.yaml` | `Ingress` | Enruta `/api`, `/archivos` y `/socket.io` al backend y `/` al frontend |

## Cómo ejecutar en local (Docker Desktop Kubernetes / Minikube)

1. Construir las imágenes locales de Docker:

```bash
docker build -t royal-barber-backend:1.0.0 ./backend
docker build -t royal-barber-frontend:1.0.0 ./frontend
```

*(Si usas **Minikube**, ejecuta antes `eval $(minikube docker-env)` o carga las imágenes con `minikube image load`.)*

2. Aplicar los manifiestos en el clúster:

```bash
kubectl apply -f k8s/
```

3. Verificar el estado de pods, servicios y el Job de semillas:

```bash
kubectl get all -n royal-barber
kubectl logs -n royal-barber job/barberia-semillas
```

4. Acceder a la aplicación:
- Vía `NodePort`: **http://localhost:30080**
- O mediante `port-forward`:
  - Frontend: `kubectl port-forward -n royal-barber svc/frontend 5173:80`
  - Backend / Swagger: `kubectl port-forward -n royal-barber svc/backend 3000:3000`
  - Mailpit: `kubectl port-forward -n royal-barber svc/mailpit 8025:8025`

5. Ejemplo de escalado horizontal en vivo:

```bash
kubectl scale deployment/frontend -n royal-barber --replicas=3
kubectl get pods -n royal-barber
```
