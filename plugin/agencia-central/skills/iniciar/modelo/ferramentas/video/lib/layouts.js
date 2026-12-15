// Portado do SMHUB. Layouts: blur (horizontal com fundo borrado), center (preenche cortando) e stack
// (destaque em cima, ex.: rosto ou produto, e o resto embaixo). Vídeo vertical de celular usa center.
// Monta o trecho de filtergraph de cada layout. Entrada [0:v], saída [base].
// Retorna { graph, gameTop } (gameTop = topo da área do vídeo, p/ posicionar o crédito).
function montar(layout, { w, h, facecam }) {
  if (layout === 'center') {
    return { graph: '[0:v]scale=-2:1920,crop=1080:1920,setsar=1[base]', gameTop: 0 };
  }
  if (layout === 'stack') {
    const [x, y, fw, fh] = facecam;
    return {
      graph:
        '[0:v]split=2[a][b];' +
        `[a]crop=${fw}:${fh}:${x}:${y},scale=1080:600:force_original_aspect_ratio=increase,crop=1080:600[top];` +
        '[b]scale=-2:1320,crop=1080:1320[bot];' +
        '[top][bot]vstack,setsar=1[base]',
      gameTop: 600,
    };
  }
  // blur
  let gh = Math.round((1080 * h) / w);
  if (gh % 2) gh += 1;
  const top = Math.round((1920 - gh) / 2);
  return {
    graph:
      '[0:v]split=2[a][b];' +
      '[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=25:5[bg];' +
      `[b]scale=1080:${gh},setsar=1[fg];` +
      `[bg][fg]overlay=0:${top},setsar=1[base]`,
    gameTop: top,
  };
}
module.exports = { montar };
