// BASE_URL: шлях, за яким розміщено вебверсію, наприклад /zemelne-pravo
module.exports = ({ config }) => ({ ...config, experiments: { ...config.experiments, baseUrl: process.env.BASE_URL || '' } });
