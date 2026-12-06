import bn from "../i18n/bn.json";
import en from "../i18n/en.json";
export type Locale="bn"|"en";
export type TranslationKey=keyof typeof bn;
const dictionaries={bn,en} as const;
export function getLocale():Locale{try{const saved=localStorage.getItem("focusflow.locale");if(saved==="bn"||saved==="en")return saved;}catch{/* storage unavailable */}return navigator.language.toLowerCase().startsWith("bn")?"bn":"bn";}
export function translate(locale:Locale,key:TranslationKey):string{return dictionaries[locale][key];}
export function setLocale(locale:Locale):void{try{localStorage.setItem("focusflow.locale",locale);}catch{/* storage unavailable */}}