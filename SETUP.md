# Report Mina — Setup en GitHub Pages

## Paso 1: Crear repositorio en GitHub

1. Ve a **github.com/new**
2. Nombre del repo: `report-mina`
3. Marca **Private**
4. Click **Create repository**

## Paso 2: Crear Personal Access Token (para los datos)

1. Ve a **github.com/settings/tokens**
2. Click **Generate new token (classic)**
3. Nombre: `Report Mina`
4. Marca SOLO el scope: **gist**
5. Click **Generate token**
6. **Copia el token** (empieza con `ghp_...`) — lo necesitarás al abrir la app

## Paso 3: Subir el código

Abre una terminal en la carpeta `report-mina` y ejecuta:

```bash
cd report-mina
git init
git add .
git commit -m "Report Mina v1.0"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/report-mina.git
git push -u origin main
```

## Paso 4: Instalar dependencias y hacer deploy

```bash
npm install
npm run build
npm run deploy
```

Esto crea una rama `gh-pages` con el build de producción.

## Paso 5: Activar GitHub Pages

1. Ve a tu repo → **Settings** → **Pages**
2. Source: **Deploy from a branch**
3. Branch: **gh-pages** / **/ (root)**
4. Click **Save**
5. Espera 2 minutos — tu app estará en:

   **https://TU_USUARIO.github.io/report-mina/**

## Paso 6: Abrir la app

1. Abre la URL en tu celular o PC
2. Pega el **Personal Access Token** del Paso 2
3. Los datos se guardarán automáticamente en un Gist privado

## Actualizar la app

Cada vez que hagas cambios al código:

```bash
npm run build
npm run deploy
```

## Notas importantes

- El **token** solo se guarda en tu navegador (localStorage), nunca sale del dispositivo
- Los **datos** se guardan en un Gist privado en tu cuenta de GitHub
- Si pierdes conexión, la app sigue funcionando con datos locales
- Al volver online, sincroniza automáticamente
- Puedes usar la app sin GitHub (modo local) presionando el enlace al final del login
