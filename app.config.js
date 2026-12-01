// Configuração dinâmica: herda tudo do app.json e permite definir o caminho base
// da versão web (ex.: GitHub Pages em /<repositório>) pela variável EXPO_BASE_URL.
module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_BASE_URL;
  if (!baseUrl) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl } };
};
