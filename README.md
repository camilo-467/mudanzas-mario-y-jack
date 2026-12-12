# Calculadora de mudanzas · Mudanzas Mario y Jack

Web estática (HTML, CSS y JavaScript sin dependencias) que calcula los m³, el vehículo y una
horquilla de precio con desglose, y envía la ficha por WhatsApp, correo o teléfono.

## Estructura

```
site/            ← lo único que se publica
  index.html     calculadora
  privacidad.html  aviso legal y privacidad (PLANTILLA)
  config.js      ← datos de la empresa, precios, muebles y viviendas tipo
  pricing.js     lógica de cálculo pura (probada)
  app.js         interfaz (solo textContent/createElement, nunca innerHTML)
  styles.css     estilos (sin fuentes ni scripts de terceros)
  _headers       cabeceras de seguridad para Cloudflare Pages
  robots.txt, sitemap.xml, favicon.svg
tests/           pruebas con node:test
```

## Antes de publicar: qué hay que completar

Todo está en `site/config.js`, salvo lo indicado:

1. `business.whatsapp`, `phone`, `email`: contacto real.
2. `business.legalName`, `nif`, `address`: datos del titular (LSSI-CE, Ley 34/2002, art. 10.1).
   Completar también los corchetes de `site/privacidad.html`.
3. `vatNote`: si los precios llevan IVA incluido o no (la LSSI-CE pide indicarlo).
4. `minimum`, `routes`, `vehicles`, `extras`: se copiaron de la propuesta anterior como punto de
   partida. Confirmarlos con la empresa.
5. `surcharges`: **son valores de ejemplo**. Pedir los recargos reales (plantas sin ascensor,
   sábado, domingo, temporada alta) o ponerlos a 0.
6. `business.reviewsUrl`: enlace a la ficha de Google, si se quiere mostrar.
7. Logo: hoy se muestran las iniciales (`business.initials`) y `site/favicon.svg`.
8. Cambiar `demoMode` a `false` y la URL de `canonical`, `og:url`, JSON-LD, `robots.txt` y
   `sitemap.xml` por la definitiva.

## Probar en local

```bash
npm test                         # pruebas de la lógica de precios (Node 18+)
python3 -m http.server -d site 8080   # abrir http://localhost:8080
```

Los módulos ES no funcionan abriendo el archivo con doble clic (`file://`): usar un servidor local.

## Publicar gratis

### Opción A: Cloudflare Pages (recomendada, aplica `_headers`)

Dashboard: **Workers & Pages → Create application → Drag and drop your files**, nombre del
proyecto (por ejemplo `mudanzas-mario-y-jack`) y subir **solo la carpeta `site/`**.
La web queda en `https://<proyecto>.pages.dev`.

O por línea de comandos: `npx wrangler pages deploy site`.

Nota: un proyecto creado arrastrando archivos no se puede pasar después a despliegue desde Git;
si se quiere despliegue automático, crear el proyecto conectado al repositorio desde el inicio.

### Opción B: GitHub Pages

Subir `site/` a un repositorio y activar Pages. GitHub Pages ignora `_headers`; la CSP de la
etiqueta `<meta>` de los HTML sigue protegiendo la página.

Recomendado: que la cuenta (Cloudflare o GitHub) sea de la empresa o quede a su nombre, y más
adelante un dominio propio.

## Seguridad y privacidad

- Sin datos personales en servidores: todo se calcula en el navegador.
- `localStorage` guarda solo inventario y opciones, nunca origen, destino ni nota.
- Entradas validadas y acotadas (cantidades 0–99, medidas 1–400 cm, km 0–2000, textos con límite).
- CSP estricta (`script-src 'self'`), sin `eval`, sin `innerHTML`, sin CDNs ni Google Fonts.
- El aviso legal es una plantilla: debe revisarlo un abogado o gestor (RGPD y LSSI-CE).

## Despliegue con Cloudflare Workers (recomendado por Cloudflare)

`wrangler.jsonc` sirve la carpeta `site/` como recursos estáticos.
En el panel: Workers & Pages → Create application → From Git repository →
GitHub → este repositorio → Deploy (comando `npx wrangler deploy`).
La dirección queda como `mudanzas-mario-y-jack.<tu-subdominio>.workers.dev`.
