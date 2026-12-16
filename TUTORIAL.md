# Óptima Salud · Nube legal: cómo cargarla y cómo funciona

## PARTE 1 · Cargarla (una sola vez, ~20 minutos)

1. **Supabase → SQL Editor → New query.** Pegá TODO el contenido de `supabase-optima-registros.sql` y tocá **Run**. No borra nada de lo que ya tenés; agrega la tabla inalterable de registros y las funciones de usuarios.
2. **Supabase → Authentication → Providers → Email:** desactivá **"Confirm email"** (si no, los profesionales nuevos no pueden entrar hasta confirmar un mail).
3. **Tu usuario de director:** Authentication → Users → *Add user* (tu email + clave, tildá *Auto Confirm User*). Después, en SQL Editor ejecutá la línea del punto 8 del SQL (`update public.perfiles set rol='director'...`) con tu email. Si ya tenías usuario de la versión anterior, solo ejecutá ese `update`.
4. **GitHub:** subí el contenido de la carpeta (reemplazá `www/optima-salud.html`), esperá a que Actions genere el APK y descargalo de "Artifacts". Instalalo en tu celular.
5. **Entrá con tu email y clave** (necesitás señal la primera vez). En la pestaña **Nubes → Importar datos anteriores** traé lo que ya tenías cargado (una vez).
6. **Mi usuario y clave → Cargar mi firma** (dibujala con el dedo o subí foto de firma y sello).
7. **Equipo → Alta:** creá a cada profesional con su email, nombre, profesión, matrícula y clave inicial; mandásela por WhatsApp. Tocá **"Habilitar ingreso"** (candado) para que puedan entrar.
8. Cada profesional instala el APK, entra con su email (primera vez con señal), cambia su clave y carga su firma.
9. Asigná a cada profesional sus pacientes (ficha del paciente → asignados) o programales turnos.

## PARTE 2 · Cómo funciona

**Sin señal.** Todo lo que cargás se guarda en el celular en el mismo instante (autoguardado). La barra de arriba dice "🟠 SIN SEÑAL · X por subir". No hay que hacer nada: al volver WiFi/datos sube solo. Si cerrás la app o se apaga el celular, no se pierde. Podés abrir la app y entrar sin señal si ya habías entrado antes en ese celular.

**Con señal.** Cada ~12 segundos (y apenas vuelve la señal) el celular sube lo nuevo y baja lo que cargaron los demás.

**Lo que registra el servidor (el profesional no lo puede tocar):** la hora oficial, el usuario que cargó (nombre y matrícula) y un sello SHA-256 encadenado con el registro anterior. Cada evolución muestra "Registrada en servidor el … · Reg. N° …". Al imprimir sale con ese sello y la firma del profesional.

**Inalterable.** La base no acepta modificar ni borrar registros (ni siquiera con tu usuario). Una corrección es un registro nuevo y el anterior queda. Los usuarios no se borran: se dan de baja.

**Vos como director.** Entrás desde tu celular → pestaña **Nubes**:
- **Actividad en vivo:** quién cargó qué y cuándo (evoluciones, fichajes, turnos, accesos a historias), filtrable.
- **Verificar cadena completa:** el servidor recalcula todos los sellos; si alguien alteró algo, dice en qué registro.
- Se registra también quién *abre* e imprime cada historia clínica.

**Autor propio.** Un celular solo sube lo que cargó su dueño: nadie firma con el nombre de otro.

## PARTE 3 · Lo que tenés que saber (honestidad)

- **Firma:** la firma dibujada es firma *electrónica*. La *firma digital* (Ley 25.506) exige certificado emitido por certificador licenciado. Vos tenés la tuya; los profesionales todavía no. Hoy la app deja cada acto atribuido a su usuario con sello de tiempo, pero no reemplaza el certificado. Recomendación: exportá periódicamente las historias y firmalas vos digitalmente.
- **Historia clínica única digital / Salta:** existe el Programa Federal Único de Digitalización de HC (Ley 27.706, Decreto 393/2023). No pude confirmar el trámite de adhesión ni los requisitos de usuario/firma de Salta; consultalo con el Ministerio de Salud de Salta o el Colegio Médico, y validá con un abogado de salud que este sistema cumple Ley 26.529, Decreto 1089/2012 y Ley 25.326.
- **Quien administra Supabase** técnicamente podría alterar la base saltando las protecciones; por eso existe la verificación de cadena (lo detecta). Guardá una copia mensual (Guardar Celular/SD).
- **Los celulares de profesionales reciben los datos de todos los pacientes** (la pantalla solo muestra los asignados). Restringirlo a nivel servidor es un paso siguiente.
- **Sin probar todavía:** la compilación del APK en GitHub Actions y el código Java nativo (se probó la app web y el SQL).
- Google Apps Script ya no hace falta; queda solo como copia de resguardo opcional.
