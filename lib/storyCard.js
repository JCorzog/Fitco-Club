function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawNotchedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w, y, r, Math.PI, Math.PI * 0.5, true);
  ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w, y + h, r, Math.PI * 1.5, Math.PI, true);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x, y + h, r, 0, Math.PI * 1.5, true);
  ctx.lineTo(x, y + r);
  ctx.arc(x, y, r, Math.PI * 0.5, 0, true);
  ctx.closePath();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth, initialSize, fontTemplate, minSize = 16) {
  let size = initialSize;
  ctx.font = fontTemplate.replace('{size}', size);
  while (ctx.measureText(text).width > maxWidth && size > minSize) {
    size -= 1;
    ctx.font = fontTemplate.replace('{size}', size);
  }
  return size;
}

const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

async function drawEditorialShell(ctx, width, height) {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  // 1. Fondo alabastro editorial
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, width, height);

  // 2. Marco exterior fino
  ctx.strokeStyle = '#102132';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  // 3. Marco interior sutil
  ctx.strokeStyle = 'rgba(16, 33, 50, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(72, 72, width - 144, height - 144);

  // 4. Encabezado ORZA
  ctx.fillStyle = '#102132';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `600 62px ${SERIF}`;
  ctx.fillText('ORZA', width / 2, 165);

  ctx.font = `500 20px ${SANS}`;
  ctx.fillStyle = 'rgba(16, 33, 50, 0.72)';
  ctx.fillText('T H E   F I T N E S S   G U I D E', width / 2, 214);

  // 5. Separador + Emblema
  const dividerY = 318;
  ctx.strokeStyle = 'rgba(16, 33, 50, 0.22)';
  ctx.lineWidth = 2;

  const orzaLogoImg = await loadImage('/orza-logo.png');
  if (orzaLogoImg) {
    ctx.beginPath();
    ctx.moveTo(130, dividerY);
    ctx.lineTo(width / 2 - 108, dividerY);
    ctx.moveTo(width / 2 + 108, dividerY);
    ctx.lineTo(width - 130, dividerY);
    ctx.stroke();

    const logoSize = 152;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(
      orzaLogoImg,
      width / 2 - logoSize / 2,
      dividerY - logoSize / 2,
      logoSize,
      logoSize
    );
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.moveTo(130, dividerY);
    ctx.lineTo(width - 130, dividerY);
    ctx.stroke();
  }
}

function drawEditorialFooter(ctx, width) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#102132';
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText('DESCUBRE Y SELLA TU PASAPORTE EN', width / 2, 1555);

  ctx.font = `600 56px ${SERIF}`;
  ctx.fillText('orzaguide.com', width / 2, 1626);

  ctx.font = `600 22px ${SANS}`;
  ctx.fillStyle = 'rgba(16, 33, 50, 0.78)';
  ctx.fillText('THE FITNESS GUIDE · CDMX', width / 2, 1686);

  ctx.font = `400 24px ${SANS}`;
  ctx.fillStyle = '#E66C5A';
  ctx.fillText('Comparte tu recorrido y etiquétanos ✦', width / 2, 1752);
}

/**
 * Genera tarjeta 9:16 (1080x1920) del Top 4 editorial
 */
export async function generateTop4StoryBlob({ userName = '', studios = [] }) {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  await drawEditorialShell(ctx, width, height);

  // Título
  ctx.textAlign = 'center';
  ctx.fillStyle = '#102132';
  ctx.font = `italic 600 66px ${SERIF}`;
  ctx.fillText('MI TOP 4 ESTUDIOS', width / 2, 452);

  if (userName && userName.trim()) {
    ctx.fillStyle = '#E66C5A';
    ctx.font = `600 22px ${SANS}`;
    ctx.fillText(`POR ${userName.trim().toUpperCase()}`, width / 2, 506);
  }

  // Marco interior
  const boxX = 120;
  const boxY = 555;
  const boxW = width - 240;
  const boxH = 890;

  ctx.strokeStyle = '#102132';
  ctx.lineWidth = 2.5;
  drawNotchedRect(ctx, boxX, boxY, boxW, boxH, 28);
  ctx.stroke();

  const numberColors = ['#E66C5A', '#102132', '#5B7083', '#6E8294'];
  const rowHeight = boxH / 4;

  for (let i = 0; i < 4; i++) {
    const studio = studios[i];
    const rowTop = boxY + i * rowHeight;
    const centerY = rowTop + rowHeight / 2;

    if (i > 0) {
      ctx.strokeStyle = 'rgba(16, 33, 50, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(boxX + 45, rowTop);
      ctx.lineTo(boxX + boxW - 45, rowTop);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = numberColors[i];
    ctx.font = `italic 600 94px ${SERIF}`;
    ctx.fillText(`0${i + 1}`, boxX + 52, centerY + 4);

    const textX = boxX + 215;
    const maxTextW = boxW - 265;

    if (studio) {
      const nameUpper = (studio.name || '').toUpperCase();
      ctx.fillStyle = '#102132';
      fitText(ctx, nameUpper, maxTextW, 40, `700 {size}px ${SANS}`);
      ctx.fillText(nameUpper, textX, centerY - 22);

      const discipline =
        Array.isArray(studio.disciplines) && studio.disciplines.length > 0
          ? studio.disciplines.slice(0, 2).join(' & ')
          : 'Boutique Studio';
      const subtitle = [studio.zone, discipline].filter(Boolean).join(' · ');

      ctx.fillStyle = 'rgba(16, 33, 50, 0.76)';
      fitText(ctx, subtitle, maxTextW, 30, `italic 500 {size}px ${SERIF}`);
      ctx.fillText(subtitle, textX, centerY + 30);
    } else {
      ctx.fillStyle = 'rgba(16, 33, 50, 0.3)';
      ctx.font = `italic 34px ${SERIF}`;
      ctx.fillText('Por descubrir...', textX, centerY);
    }
  }

  drawEditorialFooter(ctx, width);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}

/**
 * Genera tarjeta 9:16 (1080x1920) del Pasaporte CDMX del usuario
 */
export async function generatePassportStoryBlob({
  userName = 'Miembro Orza',
  uniqueCount = 0,
  totalRealStudios = 1,
  totalVisits = 0,
  homeZone = 'CDMX',
  topStudios = [],
}) {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  await drawEditorialShell(ctx, width, height);

  const safeTotal = Math.max(1, Number(totalRealStudios) || 1);
  const pct = Math.min(100, Math.round((uniqueCount / safeTotal) * 100));

  // Título
  ctx.textAlign = 'center';
  ctx.fillStyle = '#102132';
  ctx.font = `italic 600 66px ${SERIF}`;
  ctx.fillText('MI PASAPORTE CDMX', width / 2, 450);

  ctx.fillStyle = '#E66C5A';
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText(
    `${(userName || 'MIEMBRO ORZA').trim().toUpperCase()} · ${(homeZone || 'CDMX').toUpperCase()}`,
    width / 2,
    504
  );

  // Tarjeta navy principal de estadísticas
  const cardX = 115;
  const cardY = 560;
  const cardW = width - 230;
  const cardH = 340;

  ctx.fillStyle = '#102132';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fill();

  // Stats izquierda y derecha
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(250, 248, 245, 0.65)';
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText('ESTUDIOS SELLADOS', cardX + 54, cardY + 72);

  ctx.fillStyle = '#FAF8F5';
  ctx.font = `700 92px ${SERIF}`;
  ctx.fillText(`${uniqueCount}`, cardX + 54, cardY + 158);

  const numWidth = ctx.measureText(`${uniqueCount}`).width;
  ctx.fillStyle = 'rgba(250, 248, 245, 0.55)';
  ctx.font = `500 34px ${SANS}`;
  ctx.fillText(`/ ${safeTotal}`, cardX + 68 + numWidth, cardY + 170);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(250, 248, 245, 0.65)';
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText('CHECK-INS TOTALES', cardX + cardW - 54, cardY + 72);

  ctx.fillStyle = '#E66C5A';
  ctx.font = `700 92px ${SERIF}`;
  ctx.fillText(`${totalVisits}`, cardX + cardW - 54, cardY + 158);

  // Barra de progreso
  const barX = cardX + 54;
  const barY = cardY + 242;
  const barW = cardW - 108;
  const barH = 18;

  ctx.fillStyle = 'rgba(250, 248, 245, 0.16)';
  drawRoundedRect(ctx, barX, barY, barW, barH, 9);
  ctx.fill();

  const fillW = Math.max(uniqueCount > 0 ? 36 : 0, Math.round((barW * pct) / 100));
  if (fillW > 0) {
    ctx.fillStyle = '#E66C5A';
    drawRoundedRect(ctx, barX, barY, fillW, barH, 9);
    ctx.fill();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(250, 248, 245, 0.78)';
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText(`${pct}% DE LA GUÍA CDMX EXPLORADA`, barX, barY + 48);

  // Bloque inferior: Sellos favoritos / recientes
  const listX = 115;
  const listY = 945;
  const listW = width - 230;
  const listH = 515;

  ctx.strokeStyle = '#102132';
  ctx.lineWidth = 2.5;
  drawNotchedRect(ctx, listX, listY, listW, listH, 26);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(16, 33, 50, 0.55)';
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText('SELLOS DESTACADOS', width / 2, listY + 52);

  const visibleStamps = topStudios.slice(0, 4);

  if (visibleStamps.length === 0) {
    ctx.fillStyle = 'rgba(16, 33, 50, 0.45)';
    ctx.font = `italic 38px ${SERIF}`;
    ctx.fillText('Empieza tu recorrido en CDMX ✦', width / 2, listY + 265);
  } else {
    const startY = listY + 95;
    const rowH = (listH - 120) / 4;

    visibleStamps.forEach((st, idx) => {
      const y = startY + idx * rowH;
      const cy = y + rowH / 2;

      if (idx > 0) {
        ctx.strokeStyle = 'rgba(16, 33, 50, 0.12)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(listX + 44, y);
        ctx.lineTo(listX + listW - 44, y);
        ctx.stroke();
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#102132';
      fitText(
        ctx,
        (st.name || '').toUpperCase(),
        listW - 230,
        30,
        `700 {size}px ${SANS}`
      );
      ctx.fillText((st.name || '').toUpperCase(), listX + 48, cy - 12);

      ctx.fillStyle = 'rgba(16, 33, 50, 0.65)';
      ctx.font = `italic 500 24px ${SERIF}`;
      ctx.fillText(st.zone || 'CDMX', listX + 48, cy + 22);

      // Pill de conteo (ej. 5x)
      ctx.textAlign = 'right';
      ctx.fillStyle = '#E66C5A';
      ctx.font = `700 32px ${SANS}`;
      ctx.fillText(`${st.count || 1}×`, listX + listW - 48, cy + 4);
    });
  }

  drawEditorialFooter(ctx, width);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}

export async function shareOrDownloadStoryBlob(
  blob,
  filename,
  shareTitle,
  shareText
) {
  if (!blob) return;

  const file = new File([blob], filename, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      files: [file],
      title: shareTitle,
      text: shareText,
    });
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
