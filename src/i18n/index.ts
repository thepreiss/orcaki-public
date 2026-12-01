import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import ptBR_common from './locales/pt-BR/common.json';
import en_common from './locales/en/common.json';
import es_common from './locales/es/common.json';
import ht_common from './locales/ht/common.json';

const resources = {
  'pt-BR': { common: ptBR_common },
  'en': { common: en_common },
  'es': { common: es_common },
  'ht': { common: ht_common }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'pt-BR',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false // React previne XSS por padrão
    }
  });

export default i18n;
