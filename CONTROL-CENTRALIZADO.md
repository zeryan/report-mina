# Report Mina — Estrategia de Control Centralizado

## Tu situación actual (MVP con Gist)

Hoy cada usuario tiene su propia instancia: su token, su Gist, sus datos. Funciona para probar el producto, pero no te permite controlar nada como administrador.

## Estrategia de 3 fases para escalar a SaaS con control central

---

### FASE 1: Control vía Google Sheets (HOY — $0)

Lo que ya tienes puede funcionar como control centralizado básico:

**Landing page** → captura leads en tu Google Sheet
**Tú manualmente** → creas la cuenta de cada cliente (les envías su URL)
**Google Sheet como CRM** → registras: nombre, faena, plan, fecha inicio, estado pago

Ventaja: cero costo, cero código nuevo.
Límite: no puedes ver los datos de tus clientes ni controlar accesos remotamente.

---

### FASE 2: Supabase como backend central (MES 2 — Gratis hasta 500MB)

Reemplazar Gist por Supabase te da:

**Base de datos PostgreSQL** con tablas:
- `usuarios` — email, faena, plan, fecha_expiracion, activo
- `configuraciones` — config de cada faena (puntos, maquinaria, personal)
- `reportes` — reportes diarios por faena y fecha
- `pagos` — historial de pagos

**Control que ganas:**
- Ver todos los datos de todas las faenas desde un dashboard admin
- Activar/desactivar cuentas según pago
- Ver métricas: cuántos reportes hacen, cuántos días usan la app
- Bloquear acceso si no pagan (la app verifica `activo` y `fecha_expiracion`)

**Autenticación:**
- Supabase Auth (email + contraseña) — reemplaza el token de GitHub
- Row Level Security — cada usuario solo ve sus datos

**Costo:** $0 hasta 500MB y 50,000 requests/mes (suficiente para ~50 faenas)

**Migración:** Exportar datos de Gist → importar a Supabase. Un script de 1 hora.

---

### FASE 3: Dashboard de administrador (MES 3-4)

Construir un panel privado solo para ti donde veas:

**Vista general:**
- Total clientes activos / inactivos
- Ingresos mensuales recurrentes (MRR)
- Faenas que no han usado la app en 7 días (churn risk)

**Por cliente:**
- Últimos reportes
- Resultado operacional acumulado
- Plan actual y fecha de vencimiento
- Botón para extender trial / activar / desactivar

**Alertas automáticas:**
- Email cuando un trial está por vencer (día 12 de 14)
- Email cuando un cliente no usa la app en 5 días
- Email cuando un pago está próximo

---

## Arquitectura final (Fase 2+3)

```
[Landing Page]
     ↓ registro
[Google Sheets / Supabase]
     ↓ onboarding
[Report Mina App]  ←→  [Supabase DB]
                              ↑
                   [Dashboard Admin (solo tú)]
```

## Resumen de decisiones clave

| Decisión | Recomendación |
|----------|--------------|
| Autenticación | Supabase Auth (email+pass) |
| Base de datos | Supabase PostgreSQL |
| Hosting app | GitHub Pages (gratis) |
| Hosting landing | GitHub Pages o Vercel (gratis) |
| Pagos | Mercado Pago o Flow.cl (Chile) |
| Emails transaccionales | Resend.com (gratis hasta 3,000/mes) |
| CRM inicial | Google Sheets |
| Dashboard admin | React app privada en otra URL |

## Próximo paso concreto

Implementar Fase 1 completa (landing + Google Sheets CRM) y validar con 5-10 clientes pagando antes de invertir tiempo en Fase 2. Si nadie paga con el MVP actual, el problema no es la tecnología.
