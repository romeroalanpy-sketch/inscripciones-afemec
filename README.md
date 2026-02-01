# 📧 Sistema de Lista de Buena Fe - AFEMEC

## 🚀 Configuración del Envío Automático de Correos

Para que el sistema envíe correos automáticamente desde tu cuenta, sigue estos pasos:

### 1️⃣ Configurar Gmail (Recomendado)

#### Opción A: Usar Contraseña de Aplicación (Más Seguro)

1. Ve a tu cuenta de Google: https://myaccount.google.com/
2. En el menú izquierdo, selecciona **Seguridad**
3. Activa la **Verificación en dos pasos** (si no la tienes activada)
4. Busca **Contraseñas de aplicaciones**
5. Selecciona "Correo" y "Windows Computer"
6. Google te dará una contraseña de 16 caracteres (ejemplo: `abcd efgh ijkl mnop`)
7. Copia esa contraseña

#### Opción B: Permitir Aplicaciones Menos Seguras (No recomendado)

1. Ve a: https://myaccount.google.com/lesssecureapps
2. Activa "Permitir aplicaciones menos seguras"

### 2️⃣ Editar el archivo `server.js`

Abre el archivo `server.js` y busca estas líneas (alrededor de la línea 15):

```javascript
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'TU_CORREO@gmail.com', // ⬅️ Reemplaza con tu correo
        pass: 'TU_CONTRASEÑA_DE_APLICACION' // ⬅️ Pega la contraseña de aplicación
    }
});
```

**Ejemplo:**
```javascript
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'afemec.torneos@gmail.com',
        pass: 'abcd efgh ijkl mnop'
    }
});
```

También busca la línea 68 y reemplaza el correo:
```javascript
from: '"AFEMEC - Lista de Buena Fe" <TU_CORREO@gmail.com>',
```

### 3️⃣ Instalar Dependencias

Abre PowerShell como Administrador y ejecuta:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Luego, en la carpeta del proyecto:

```bash
npm install
```

### 4️⃣ Iniciar el Servidor

```bash
npm start
```

Deberías ver:
```
🚀 Servidor iniciado en http://localhost:3000
📧 Sistema de correos configurado y listo
```

### 5️⃣ Usar el Formulario

1. Abre tu navegador en: `http://localhost:3000`
2. Llena el formulario de inscripción
3. Al hacer clic en "Confirmar Inscripción":
   - Se descargará el PDF automáticamente
   - Se enviará un correo AUTOMÁTICO al email del jugador
   - ¡Todo sin que tengas que hacer nada más!

---

## 🔧 Otros Proveedores de Correo

### Outlook/Hotmail
```javascript
service: 'hotmail'
```

### Yahoo
```javascript
service: 'yahoo'
```

### Otro proveedor (SMTP manual)
```javascript
host: 'smtp.tuproveedor.com',
port: 587,
secure: false,
auth: {
    user: 'tu@correo.com',
    pass: 'tu_contraseña'
}
```

---

## ❓ Solución de Problemas

**Error: "Invalid login"**
- Verifica que la contraseña de aplicación esté correcta (sin espacios)
- Asegúrate de tener la verificación en dos pasos activada

**Error: "ECONNREFUSED"**
- Verifica tu conexión a internet
- Algunos antivirus bloquean el puerto 587

**El correo llega a SPAM**
- Es normal al principio. Pide al destinatario que marque como "No es spam"

---

¡Listo! Ahora tienes un sistema completamente automático. 🎉
