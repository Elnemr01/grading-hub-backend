import i18next from "i18next";
import en from "../locals/en.json" with { type: "json" };
import ar from "../locals/ar.json" with { type: "json" };
import middleware from "i18next-http-middleware/cjs";

i18next.use(middleware.LanguageDetector).init({
    fallbackLng: "en",
    supportedLngs: ["en", "ar"],
    resources: {
        en: { translation: en },
        ar: { translation: ar },
    },
    detection: {
        order: ["header"],
    },
});

export default i18next;
export const i18nMiddleware = middleware.handle(i18next);