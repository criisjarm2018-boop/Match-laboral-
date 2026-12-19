# Match Laboral — Sitio Web Responsive (Etapa 1)

**El talento encuentra su oportunidad.**  
Plataforma web de contratación laboral basada en coincidencias mutuas para Panamá.  
Construida con React, TypeScript, Vite, Tailwind CSS y Firebase (plan gratuito Spark).

---

## Dominio gratuito en Firebase Hosting

- Principal: `https://match-laboral.web.app`
- Alternativo: `https://match-laboral.firebaseapp.com`

---

## 1. Requisitos previos

- Node.js 20 o superior
- npm 10 o superior
- Cuenta de Google / Firebase Console (plan gratuito **Spark**, sin habilitar facturación)
- Firebase CLI: `npm install -g firebase-tools`

---

## 2. Configurar Firebase (sin servicios de pago)

1. Ve a [Firebase Console](https://console.firebase.google.com/) y crea o abre el proyecto **`match-laboral`**.
   - Si el ID `match-laboral` ya está tomado globalmente, elige un ID disponible (por ejemplo `match-laboral-pa`) y actualízalo en `.firebaserc`.
2. En **Configuración del proyecto → Tus apps**, registra una **App Web (`</>`)**.
3. Copia el archivo `.env.example` a `.env` y pega tus credenciales:

   ```bash
   cp .env.example .env
   ```

4. Activa los productos gratuitos en el plan Spark:
   - **Authentication**: habilita *Correo electrónico/contraseña* y *Google*. En *Configuración → Dominios autorizados*, agrega `match-laboral.web.app`, `match-laboral.firebaseapp.com` y `localhost`.
   - **Firestore Database**: crea la base de datos en modo producción (región sugerida `us-east1` o la más cercana).
   - **Storage**: habilítalo únicamente si deseas subir fotos y currículums en las siguientes etapas (en algunos proyectos nuevos Firebase puede solicitar plan Blaze para Storage; no lo actives sin autorización).

5. Para asignar el rol `admin` a tu cuenta (no se permite desde el cliente por seguridad):
   - Inicia sesión una vez en el sitio web para crear tu documento en `users/{uid}`.
   - En Firestore Console, edita el campo `role` de ese documento a `"admin"`.

---

## 3. Desarrollo local

```bash
cd web
npm install
npm run dev
```

Validación de tipos y compilación de producción:

```bash
npm run typecheck
npm run build
```

---

## 4. Publicación en Firebase Hosting

```bash
firebase login
firebase use match-laboral
firebase deploy --only firestore:rules,firestore:indexes
firebase deploy --only hosting
```

Cuando habilites Storage (si aplica en tu plan), ejecuta también:

```bash
firebase deploy --only storage
```

---

## 5. Estructura de la Etapa 1

- `src/data/occupations.ts`: **Catálogo único centralizado** con las 35 ocupaciones de Panamá + **OTRA PROFESIÓN U OFICIO** y provincias.
- `src/lib/firebase.ts`: Inicialización real de Firebase Auth, Firestore y Storage desde `.env`.
- `src/contexts/AuthContext.tsx`: Registro, inicio de sesión, Google Sign-In, recuperación de contraseña y perfil en Firestore.
- `src/lib/jobs.ts`: Lectura y filtrado real de vacantes activas desde Firestore.
- `src/lib/matching.ts`: Cálculo transparente del porcentaje y criterios de compatibilidad.
- `src/pages/HomePage.tsx`: Portada profesional, buscador, botones BUSCO EMPLEO / NECESITO CONTRATAR, categorías, vacantes recientes, cómo funciona y ventajas.
- `src/pages/AuthPage.tsx`: Registro e inicio de sesión para trabajadores y empleadores.
- `src/pages/JobsPage.tsx`: Explorador web de vacantes reales con filtros.
- `src/pages/DashboardPage.tsx`: Base de paneles por rol (`worker`, `employer`, `admin`).
- `firestore.rules` y `storage.rules`: Reglas de seguridad zero-trust.
