// LOSSQ_CORRECT_PROJECT_REDEPLOY_20260611210133
"use client";

// LOSSQ_MANUAL_EXPOSURE_INPUTS_FRONTEND_REDEPLOY_V2

import { useRouter } from "next/navigation";
import SubmissionEvidence from "./submission-evidence";
import LossRunComparison from "./loss-run-comparison";


import { useEffect, useState, useRef, type ReactNode } from "react";


async function lossqDashboardBackendProfileCompleteV1(API: string, token: string | null) {
 if (typeof window === "undefined") return false;

 try {
  if (!token) return false;

  const res = await fetch(`${API}/auth/agency-profile`, {
   headers: {
    Authorization: `Bearer ${token}`,
   },
  });

  if (!res.ok) return false;

  const data = await res.json();
  const profile = data?.profile || data?.agency_profile || data?.agencyProfile || data || {};

  const companyName = String(
   profile.company_name ||
   profile.companyName ||
   profile.agency_name ||
   profile.agencyName ||
   profile.organization_name ||
   profile.organizationName ||
   ""
  ).trim();

  const producingAgency = String(
   profile.producing_agency ||
   profile.producingAgency ||
   profile.agency_name ||
   profile.agencyName ||
   ""
  ).trim();

  const supportEmail = String(
   profile.support_email ||
   profile.supportEmail ||
   profile.email ||
   ""
  ).trim();

  if (!companyName && !producingAgency && !supportEmail) return false;

  // LOSSQ_DASHBOARD_BACKEND_ONBOARDING_PROFILE_CHECK_V1
  localStorage.setItem("lossq_onboarding_complete", "true");
  localStorage.setItem("lossq_company_profile_onboarding_complete", "true");
  localStorage.setItem("lossq_onboarding_completed_at", new Date().toISOString());

  if (companyName) localStorage.setItem("lossq_company_name", companyName);
  if (producingAgency) localStorage.setItem("lossq_producing_agency", producingAgency);
  if (supportEmail) localStorage.setItem("lossq_support_email", supportEmail);

  if (profile.market_country || profile.country) {
   localStorage.setItem("lossq_market_country", String(profile.market_country || profile.country));
  }

  if (profile.market_region_code || profile.state || profile.province) {
   localStorage.setItem("lossq_market_region_code", String(profile.market_region_code || profile.state || profile.province));
  }

  if (profile.market_currency || profile.currency) {
   localStorage.setItem("lossq_market_currency", String(profile.market_currency || profile.currency));
  }

  if (profile.language_output_mode || profile.languageOutput || profile.market_language) {
   localStorage.setItem("lossq_language_output_mode", String(profile.language_output_mode || profile.languageOutput || profile.market_language));
  }

  if (profile.agency_license_number || profile.license_number || profile.licenseNumber) {
   localStorage.setItem("lossq_agency_license_number", String(profile.agency_license_number || profile.license_number || profile.licenseNumber));
  }

  return true;
 } catch {
  return false;
 }
}



// LOSSQ_DASHBOARD_POST_PAYMENT_ONBOARDING_GATE_V1
function lossqDashboardPostPaymentOnboardingRequiredV1() {
 if (typeof window === "undefined") return false;

 try {
  const params = new URLSearchParams(window.location.search);
  const result = String(
   params.get("billing") ||
    params.get("checkout") ||
    params.get("payment") ||
    ""
  ).toLowerCase();

  return (
   localStorage.getItem("lossq_pending_paid_onboarding") === "true" ||
   sessionStorage.getItem("lossq_pending_paid_onboarding") === "true" ||
   ["success", "paid", "complete", "completed"].includes(result)
  );
 } catch {
  return false;
 }
}

function lossqDashboardClearPostPaymentOnboardingFlagsV1() {
 if (typeof window === "undefined") return;

 try {
  localStorage.removeItem("lossq_pending_paid_onboarding");
  sessionStorage.removeItem("lossq_pending_paid_onboarding");
 } catch {}
}


function lossqCompanyProfileSetupAlreadyCompleteInBrowser() {
 if (typeof window === "undefined") return false;

 try {
  return (
   localStorage.getItem("lossq_onboarding_complete") === "true" ||
   localStorage.getItem("lossq_company_profile_onboarding_complete") === "true" ||
   Boolean(String(localStorage.getItem("lossq_company_name") || "").trim()) ||
   Boolean(String(localStorage.getItem("lossq_producing_agency") || "").trim())
  );
 } catch {
  return false;
 }
}

import {


 BarChart,
 Bar,
 LineChart,
 Line,
 PieChart,
 Pie,
 Cell,
 XAxis,
 YAxis,
 CartesianGrid,
 Tooltip,
 ResponsiveContainer,
} from "recharts";

const API =
 process.env.NEXT_PUBLIC_API_URL || "https://lossq-production.up.railway.app";

const exposureFieldAliases: Record<string, string> = {
 experience_mod: "mod",
 revenue: "sales",
 property_tiv: "tiv",
 liquor_sales: "alcohol_sales",
};

function extractedExposureValues(validation: AnyObject | undefined) {
 return validation?.extracted_exposure_values ||
  (validation?.pdf_exposure_values
   ? { payroll: "", employee_count: "", experience_mod: "", current_premium: "", ...validation.pdf_exposure_values }
   : {});
}

function isManagedExposureField(key: string, validation: AnyObject | undefined, updates?: AnyObject) {
 const field = Object.keys(exposureFieldAliases).find((name) => exposureFieldAliases[name] === key) || key;
 return [extractedExposureValues(validation), validation?.exposure_overrides, updates]
  .some((values) => Object.prototype.hasOwnProperty.call(values || {}, field));
}

// LOSSQ_CLEAN_UPLOAD_ERROR_MESSAGE_V1
function lossqCleanUploadErrorMessage(status?: any): string {
 if (status === 401 || status === 403) {
  return "Your session expired. Please log in again.";
 }
 return "Upload failed. Please try another file or contact support.";
}


const SESSION_TIMEOUT_MS = 1000 * 60 * 60 * 24;
const PROFILE_CACHE_KEY = "lossq_account_profiles";
const SELECTED_POLICY_CACHE_KEY = "lossq_selected_policy_number";
const SELECTED_CLAIM_CACHE_KEY = "lossq_selected_claim";
const CURRENT_UPLOAD_CACHE_KEY = "lossq_current_upload_claims";

// LOSSQ_FRONTEND_PLAN_FUNCTION_LIMITS_V1
const LOSSQ_PLAN_FUNCTION_LIMITS: Record<string, string[]> = {
 // LOSSQ_FRONTEND_BETA_ACCESS_PLAN_V1
 beta: [
  "overview",
  "account_profiles",
  "loss_run_upload",
  "claims_analysis",
  "renewal_score",
  "renewal_memo",
  "reports",
  "pdf_exports",
  "copilot",
  "carrier_packet",
  "submission_builder",
  "carrier_email_draft",
  "charts",
 ],

 free: [
  "overview",
  "account_profiles",
  "loss_run_upload",
  "claims_dashboard",
  "exposure_inputs",
 ],
 starter: [
  "overview",
  "account_profiles",
  "loss_run_upload",
  "claims_dashboard",
  "exposure_inputs",
  "ai_summary",
  "renewal_memo",
  "pdf_exports",
 ],
 professional: [
  "overview",
  "account_profiles",
  "loss_run_upload",
  "claims_dashboard",
  "exposure_inputs",
  "ai_summary",
  "renewal_memo",
  "pdf_exports",
  "renewal_risk",
  "underwriter_decision",
  "carrier_appetite",
  "carrier_match",
  "submission_readiness",
  "premium_forecast",
  "submission_builder",
  "carrier_packet",
  "carrier_email_draft",
  "advanced_analytics",
  "charts",


 ],
 agency: [
  "overview",
  "account_profiles",
  "loss_run_upload",
  "claims_dashboard",
  "exposure_inputs",
  "ai_summary",
  "renewal_memo",
  "pdf_exports",
  "renewal_risk",
  "underwriter_decision",
  "carrier_appetite",
  "carrier_match",
  "submission_readiness",
  "premium_forecast",
  "submission_builder",
  "carrier_packet",
  "carrier_email_draft",
  "advanced_analytics",
  "audit_logs",
  "team_management",
  "user_permissions",
  "charts",

 ],
 founding_agency: [
  "overview",
  "account_profiles",
  "loss_run_upload",
  "claims_dashboard",
  "exposure_inputs",
  "ai_summary",
  "renewal_memo",
  "pdf_exports",
  "renewal_risk",
  "underwriter_decision",
  "carrier_appetite",
  "carrier_match",
  "submission_readiness",
  "premium_forecast",
  "submission_builder",
  "carrier_packet",
  "carrier_email_draft",
  "advanced_analytics",
  "audit_logs",
  "team_management",
  "user_permissions",
 ],
};

// LOSSQ_PROFESSIONAL_CHARTS_INCLUDED_V1
// LOSSQ_PROFESSIONAL_ADVANCED_ANALYTICS_INCLUDED_V1
// LOSSQ_PROFESSIONAL_AGENCY_CHARTS_ACCESS_V1
const LOSSQ_TOOL_REQUIRED_FEATURE: Record<string, string> = {
 overview: "overview",
 profiles: "account_profiles",
 upload: "loss_run_upload",
 "exposure-inputs": "exposure_inputs",
 claims: "claims_dashboard",
 summary: "ai_summary",
 memo: "renewal_memo",
 "renewal-risk": "renewal_risk",
 decision: "underwriter_decision",
 "carrier-appetite": "carrier_appetite",
 "carrier-match": "carrier_match",
 "submission-readiness": "submission_readiness",
 "premium-forecast": "premium_forecast",
 "submission-builder": "submission_builder",
 charts: "advanced_analytics",
};

const LOSSQ_FEATURE_LABELS: Record<string, string> = {
 renewal_risk: "Renewal Risk",
 underwriter_decision: "Underwriter Decision",
 carrier_appetite: "Carrier Appetite",
 carrier_match: "Carrier Match",
 submission_readiness: "Submission Readiness",
 premium_forecast: "Premium Forecast",
 submission_builder: "Submission Builder",
 carrier_packet: "Carrier Packet",
 carrier_email_draft: "Prepare Carrier Email",
 advanced_analytics: "Advanced Analytics",
 audit_logs: "Audit Logs",
 team_management: "Team Management",
 user_permissions: "User Permissions",
};

const LOSSQ_LANGUAGE_LABELS: Record<string, string> = {
 english: "English",
 en: "English",
 french: "French / Francais",
 fr: "French / Francais",
 spanish: "Spanish / Espanol",
 es: "Spanish / Espanol",
 portuguese: "Portuguese / Portugues",
 pt: "Portuguese / Portugues",
 german: "German / Deutsch",
 de: "German / Deutsch",
 italian: "Italian / Italiano",
 it: "Italian / Italiano",
 dutch: "Dutch / Nederlands",
 nl: "Dutch / Nederlands",
 arabic: "Arabic",
 ar: "Arabic",
 chinese: "Chinese",
 zh: "Chinese",
 japanese: "Japanese",
 ja: "Japanese",
 korean: "Korean",
 ko: "Korean",
 hindi: "Hindi",
 hi: "Hindi",
 punjabi: "Punjabi",
 pa: "Punjabi",
 urdu: "Urdu",
 ur: "Urdu",
 vietnamese: "Vietnamese",
 vi: "Vietnamese",
 tagalog: "Tagalog / Filipino",
 filipino: "Tagalog / Filipino",
 tl: "Tagalog / Filipino",
 polish: "Polish",
 pl: "Polish",
 russian: "Russian",
 ru: "Russian",
 ukrainian: "Ukrainian",
 uk: "Ukrainian",
 greek: "Greek",
 el: "Greek",
 turkish: "Turkish",
 tr: "Turkish",
 hebrew: "Hebrew",
 he: "Hebrew",
 swahili: "Swahili",
 sw: "Swahili",
};

const LOSSQ_DASHBOARD_LANGUAGE_TEXT: Record<string, Record<string, string>> = {
 english: {},
 french: {
  overview: "Vue d'ensemble",
  profiles: "Profils transporteurs",
  upload: "Centre de televersement",
  exposureInputs: "Donnees d'exposition",
  submissionBuilder: "Creation de soumission",
  renewalRisk: "Risque de renouvellement",
  premiumForecast: "Prevision de prime",
  decision: "Decision de souscription",
  carrierAppetite: "Appetit transporteur",
  submissionReadiness: "Preparation de soumission",
  carrierMatch: "Correspondance transporteurs",
  summary: "Resume IA",
  memo: "Memo de renouvellement",
  charts: "Graphiques",
  claims: "Sinistres",
  totalClaims: "Total des sinistres",
  openClaims: "Sinistres ouverts",
  totalIncurred: "Total engage",
  riskLevel: "Niveau de risque",
  renewalProbability: "Probabilite de renouvellement",
  marketContext: "Contexte marche",
  outputLanguage: "Langue de sortie",
  reviewLanguage: "Modifier la langue",
  dashboardIntro: "Selectionnez un outil dans la barre laterale pour analyser les sinistres, le risque de renouvellement, les decisions de souscription, les rapports et la strategie transporteur.",
 },
 spanish: {
  overview: "Resumen",
  profiles: "Perfiles de aseguradoras",
  upload: "Centro de carga",
  exposureInputs: "Datos de exposicion",
  submissionBuilder: "Constructor de presentacion",
  renewalRisk: "Riesgo de renovacion",
  premiumForecast: "Pronostico de prima",
  decision: "Decision de suscripcion",
  carrierAppetite: "Apetito de aseguradora",
  submissionReadiness: "Preparacion de presentacion",
  carrierMatch: "Coincidencia de aseguradoras",
  summary: "Resumen IA",
  memo: "Memo de renovacion",
  charts: "Graficos",
  claims: "Reclamos",
  totalClaims: "Total de reclamos",
  openClaims: "Reclamos abiertos",
  totalIncurred: "Total incurrido",
  riskLevel: "Nivel de riesgo",
  renewalProbability: "Probabilidad de renovacion",
  marketContext: "Contexto de mercado",
  outputLanguage: "Idioma de salida",
  reviewLanguage: "Cambiar idioma",
  dashboardIntro: "Seleccione una herramienta en la barra lateral para analizar reclamos, riesgo de renovacion, decisiones de suscripcion, informes y estrategia de aseguradoras.",
  },
 german: {
  overview: "Übersicht",
  profiles: "Versichererprofile",
  upload: "Upload-Center",
  exposureInputs: "Expositionsdaten",
  submissionBuilder: "Einreichung erstellen",
  renewalRisk: "Verlängerungsrisiko",
  premiumForecast: "Prämienprognose",
  decision: "Underwriter-Entscheidung",
  carrierAppetite: "Versichererappetit",
  submissionReadiness: "Einreichungsbereitschaft",
  carrierMatch: "Versichererabgleich",
  summary: "KI-Zusammenfassung",
  memo: "Verlängerungsnotiz",
  charts: "Diagramme",
  claims: "Schäden",
  totalClaims: "Schäden gesamt",
  openClaims: "Offene Schäden",
  totalIncurred: "Gesamtaufwand",
  riskLevel: "Risikostufe",
  renewalProbability: "Verlängerungswahrscheinlichkeit",
  marketContext: "Marktkontext",
  outputLanguage: "Ausgabesprache",
  reviewLanguage: "Sprache ändern",
  dashboardIntro: "Wählen Sie ein Werkzeug aus der Seitenleiste, um Schäden, Verlängerungsrisiko, Underwriting-Entscheidungen, Berichte und Versichererstrategie zu analysieren.",
 },
 italian: {
  overview: "Panoramica",
  profiles: "Profili compagnie",
  upload: "Centro caricamento",
  exposureInputs: "Dati di esposizione",
  submissionBuilder: "Creazione proposta",
  renewalRisk: "Rischio rinnovo",
  premiumForecast: "Previsione premio",
  decision: "Decisione underwriting",
  carrierAppetite: "Appetito compagnia",
  submissionReadiness: "Prontezza proposta",
  carrierMatch: "Abbinamento compagnie",
  summary: "Riepilogo IA",
  memo: "Memo rinnovo",
  charts: "Grafici",
  claims: "Sinistri",
  totalClaims: "Sinistri totali",
  openClaims: "Sinistri aperti",
  totalIncurred: "Totale sostenuto",
  riskLevel: "Livello di rischio",
  renewalProbability: "Probabilità di rinnovo",
  marketContext: "Contesto di mercato",
  outputLanguage: "Lingua output",
  reviewLanguage: "Cambia lingua",
  dashboardIntro: "Seleziona uno strumento dalla barra laterale per analizzare sinistri, rischio di rinnovo, decisioni underwriting, report e strategia delle compagnie.",
 },
 dutch: {
  overview: "Overzicht",
  profiles: "Verzekeraarprofielen",
  upload: "Uploadcentrum",
  exposureInputs: "Blootstellingsgegevens",
  submissionBuilder: "Indiening maken",
  renewalRisk: "Verlengingsrisico",
  premiumForecast: "Premieprognose",
  decision: "Underwriterbesluit",
  carrierAppetite: "Verzekeraarsappetite",
  submissionReadiness: "Indieningsgereedheid",
  carrierMatch: "Verzekeraarsmatch",
  summary: "AI-samenvatting",
  memo: "Verlengingsmemo",
  charts: "Grafieken",
  claims: "Claims",
  totalClaims: "Totaal claims",
  openClaims: "Open claims",
  totalIncurred: "Totaal geleden",
  riskLevel: "Risiconiveau",
  renewalProbability: "Verlengingskans",
  marketContext: "Marktcontext",
  outputLanguage: "Uitvoertaal",
  reviewLanguage: "Taal wijzigen",
  dashboardIntro: "Selecteer een hulpmiddel in de zijbalk om claims, verlengingsrisico, underwritingbesluiten, rapporten en verzekeraarsstrategie te analyseren.",
 },
 arabic: {
  overview: "نظرة عامة",
  profiles: "ملفات شركات التأمين",
  upload: "مركز الرفع",
  exposureInputs: "مدخلات التعرض",
  submissionBuilder: "منشئ التقديم",
  renewalRisk: "مخاطر التجديد",
  premiumForecast: "توقع القسط",
  decision: "قرار المكتتب",
  carrierAppetite: "شهية شركة التأمين",
  submissionReadiness: "جاهزية التقديم",
  carrierMatch: "مطابقة شركات التأمين",
  summary: "ملخص الذكاء الاصطناعي",
  memo: "مذكرة التجديد",
  charts: "الرسوم البيانية",
  claims: "المطالبات",
  totalClaims: "إجمالي المطالبات",
  openClaims: "المطالبات المفتوحة",
  totalIncurred: "إجمالي المتكبد",
  riskLevel: "مستوى المخاطر",
  renewalProbability: "احتمال التجديد",
  marketContext: "سياق السوق",
  outputLanguage: "لغة الإخراج",
  reviewLanguage: "تغيير اللغة",
  dashboardIntro: "اختر أداة من الشريط الجانبي لتحليل المطالبات ومخاطر التجديد وقرارات الاكتتاب والتقارير واستراتيجية شركات التأمين.",
 },
 chinese: {
  overview: "概览",
  profiles: "保险公司档案",
  upload: "上传中心",
  exposureInputs: "风险暴露输入",
  submissionBuilder: "提交生成器",
  renewalRisk: "续保风险",
  premiumForecast: "保费预测",
  decision: "核保决定",
  carrierAppetite: "保险公司承保偏好",
  submissionReadiness: "提交准备度",
  carrierMatch: "保险公司匹配",
  summary: "AI 摘要",
  memo: "续保备忘录",
  charts: "图表",
  claims: "理赔",
  totalClaims: "理赔总数",
  openClaims: "未结理赔",
  totalIncurred: "总发生额",
  riskLevel: "风险等级",
  renewalProbability: "续保概率",
  marketContext: "市场背景",
  outputLanguage: "输出语言",
  reviewLanguage: "更改语言",
  dashboardIntro: "从侧边栏选择工具，以分析理赔、续保风险、核保决定、报告和保险公司策略。",
 },
 japanese: {
  overview: "概要",
  profiles: "保険会社プロファイル",
  upload: "アップロードセンター",
  exposureInputs: "エクスポージャー入力",
  submissionBuilder: "提出書類ビルダー",
  renewalRisk: "更新リスク",
  premiumForecast: "保険料予測",
  decision: "アンダーライター判断",
  carrierAppetite: "保険会社の引受意欲",
  submissionReadiness: "提出準備度",
  carrierMatch: "保険会社マッチ",
  summary: "AI要約",
  memo: "更新メモ",
  charts: "チャート",
  claims: "保険金請求",
  totalClaims: "請求総数",
  openClaims: "未解決請求",
  totalIncurred: "総発生額",
  riskLevel: "リスクレベル",
  renewalProbability: "更新確率",
  marketContext: "市場コンテキスト",
  outputLanguage: "出力言語",
  reviewLanguage: "言語を変更",
  dashboardIntro: "サイドバーからツールを選択して、請求、更新リスク、引受判断、レポート、保険会社戦略を分析します。",
 },
 korean: {
  overview: "개요",
  profiles: "보험사 프로필",
  upload: "업로드 센터",
  exposureInputs: "노출 정보 입력",
  submissionBuilder: "제출 자료 작성",
  renewalRisk: "갱신 위험",
  premiumForecast: "보험료 예측",
  decision: "언더라이터 결정",
  carrierAppetite: "보험사 인수 성향",
  submissionReadiness: "제출 준비도",
  carrierMatch: "보험사 매칭",
  summary: "AI 요약",
  memo: "갱신 메모",
  charts: "차트",
  claims: "클레임",
  totalClaims: "총 클레임",
  openClaims: "미결 클레임",
  totalIncurred: "총 발생 손해액",
  riskLevel: "위험 수준",
  renewalProbability: "갱신 가능성",
  marketContext: "시장 맥락",
  outputLanguage: "출력 언어",
  reviewLanguage: "언어 변경",
  dashboardIntro: "사이드바에서 도구를 선택해 클레임, 갱신 위험, 언더라이팅 결정, 보고서, 보험사 전략을 분석하세요.",
 },
 hindi: {
  overview: "अवलोकन",
  profiles: "बीमा कंपनी प्रोफाइल",
  upload: "अपलोड केंद्र",
  exposureInputs: "एक्सपोजर इनपुट",
  submissionBuilder: "सबमिशन बिल्डर",
  renewalRisk: "नवीनीकरण जोखिम",
  premiumForecast: "प्रीमियम पूर्वानुमान",
  decision: "अंडरराइटर निर्णय",
  carrierAppetite: "बीमा कंपनी रुचि",
  submissionReadiness: "सबमिशन तैयारी",
  carrierMatch: "बीमा कंपनी मिलान",
  summary: "AI सारांश",
  memo: "नवीनीकरण मेमो",
  charts: "चार्ट",
  claims: "दावे",
  totalClaims: "कुल दावे",
  openClaims: "खुले दावे",
  totalIncurred: "कुल खर्च",
  riskLevel: "जोखिम स्तर",
  renewalProbability: "नवीनीकरण संभावना",
  marketContext: "बाजार संदर्भ",
  outputLanguage: "आउटपुट भाषा",
  reviewLanguage: "भाषा बदलें",
  dashboardIntro: "दावों, नवीनीकरण जोखिम, अंडरराइटिंग निर्णयों, रिपोर्ट और बीमा रणनीति का विश्लेषण करने के लिए साइडबार से टूल चुनें.",
 },
 punjabi: {
  overview: "ਸੰਖੇਪ",
  profiles: "ਬੀਮਾ ਕੰਪਨੀ ਪ੍ਰੋਫਾਈਲਾਂ",
  upload: "ਅਪਲੋਡ ਕੇਂਦਰ",
  exposureInputs: "ਐਕਸਪੋਜ਼ਰ ਇਨਪੁੱਟ",
  submissionBuilder: "ਸਬਮਿਸ਼ਨ ਬਿਲਡਰ",
  renewalRisk: "ਨਵੀਨੀਕਰਨ ਜੋਖਮ",
  premiumForecast: "ਪ੍ਰੀਮੀਅਮ ਅਨੁਮਾਨ",
  decision: "ਅੰਡਰਰਾਈਟਰ ਫੈਸਲਾ",
  carrierAppetite: "ਬੀਮਾ ਕੰਪਨੀ ਰੁਚੀ",
  submissionReadiness: "ਸਬਮਿਸ਼ਨ ਤਿਆਰੀ",
  carrierMatch: "ਬੀਮਾ ਕੰਪਨੀ ਮਿਲਾਣ",
  summary: "AI ਸੰਖੇਪ",
  memo: "ਨਵੀਨੀਕਰਨ ਮੈਮੋ",
  charts: "ਚਾਰਟ",
  claims: "ਦਾਅਵੇ",
  totalClaims: "ਕੁੱਲ ਦਾਅਵੇ",
  openClaims: "ਖੁੱਲ੍ਹੇ ਦਾਅਵੇ",
  totalIncurred: "ਕੁੱਲ ਖਰਚ",
  riskLevel: "ਜੋਖਮ ਪੱਧਰ",
  renewalProbability: "ਨਵੀਨੀਕਰਨ ਸੰਭਾਵਨਾ",
  marketContext: "ਬਾਜ਼ਾਰ ਸੰਦਰਭ",
  outputLanguage: "ਆਉਟਪੁੱਟ ਭਾਸ਼ਾ",
  reviewLanguage: "ਭਾਸ਼ਾ ਬਦਲੋ",
  dashboardIntro: "ਦਾਅਵੇ, ਨਵੀਨੀਕਰਨ ਜੋਖਮ, ਅੰਡਰਰਾਈਟਿੰਗ ਫੈਸਲੇ, ਰਿਪੋਰਟਾਂ ਅਤੇ ਬੀਮਾ ਰਣਨੀਤੀ ਦਾ ਵਿਸ਼ਲੇਸ਼ਣ ਕਰਨ ਲਈ ਸਾਈਡਬਾਰ ਤੋਂ ਟੂਲ ਚੁਣੋ.",
 },
 urdu: {
  overview: "جائزہ",
  profiles: "انشورنس کمپنی پروفائلز",
  upload: "اپ لوڈ مرکز",
  exposureInputs: "ایکسپوژر معلومات",
  submissionBuilder: "سبمیشن بلڈر",
  renewalRisk: "تجدید کا خطرہ",
  premiumForecast: "پریمیم پیش گوئی",
  decision: "انڈر رائٹر فیصلہ",
  carrierAppetite: "انشورنس کمپنی کی دلچسپی",
  submissionReadiness: "سبمیشن تیاری",
  carrierMatch: "انشورنس کمپنی میچ",
  summary: "AI خلاصہ",
  memo: "تجدید میمو",
  charts: "چارٹس",
  claims: "کلیمز",
  totalClaims: "کل کلیمز",
  openClaims: "کھلے کلیمز",
  totalIncurred: "کل خرچ",
  riskLevel: "خطرے کی سطح",
  renewalProbability: "تجدید کا امکان",
  marketContext: "مارکیٹ سیاق",
  outputLanguage: "آؤٹ پٹ زبان",
  reviewLanguage: "زبان تبدیل کریں",
  dashboardIntro: "کلیمز، تجدید کے خطرے، انڈر رائٹنگ فیصلوں، رپورٹس اور انشورنس حکمت عملی کا تجزیہ کرنے کے لیے سائیڈ بار سے ٹول منتخب کریں.",
 },
 vietnamese: {
  overview: "Tổng quan",
  profiles: "Hồ sơ hãng bảo hiểm",
  upload: "Trung tâm tải lên",
  exposureInputs: "Dữ liệu phơi nhiễm",
  submissionBuilder: "Tạo hồ sơ gửi",
  renewalRisk: "Rủi ro tái tục",
  premiumForecast: "Dự báo phí",
  decision: "Quyết định thẩm định",
  carrierAppetite: "Khẩu vị hãng bảo hiểm",
  submissionReadiness: "Mức sẵn sàng hồ sơ",
  carrierMatch: "Ghép hãng bảo hiểm",
  summary: "Tóm tắt AI",
  memo: "Ghi nhớ tái tục",
  charts: "Biểu đồ",
  claims: "Bồi thường",
  totalClaims: "Tổng bồi thường",
  openClaims: "Bồi thường mở",
  totalIncurred: "Tổng phát sinh",
  riskLevel: "Mức rủi ro",
  renewalProbability: "Xác suất tái tục",
  marketContext: "Bối cảnh thị trường",
  outputLanguage: "Ngôn ngữ đầu ra",
  reviewLanguage: "Đổi ngôn ngữ",
  dashboardIntro: "Chọn một công cụ từ thanh bên để phân tích bồi thường, rủi ro tái tục, quyết định thẩm định, báo cáo và chiến lược hãng bảo hiểm.",
 },
 tagalog: {
  overview: "Pangkalahatan",
  profiles: "Mga Profile ng Carrier",
  upload: "Upload Center",
  exposureInputs: "Mga Exposure Input",
  submissionBuilder: "Submission Builder",
  renewalRisk: "Panganib sa Renewal",
  premiumForecast: "Premium Forecast",
  decision: "Desisyon ng Underwriter",
  carrierAppetite: "Carrier Appetite",
  submissionReadiness: "Kahandaan ng Submission",
  carrierMatch: "Carrier Match",
  summary: "AI Summary",
  memo: "Renewal Memo",
  charts: "Mga Chart",
  claims: "Mga Claim",
  totalClaims: "Kabuuang Claim",
  openClaims: "Bukas na Claim",
  totalIncurred: "Kabuuang Incurred",
  riskLevel: "Antas ng Panganib",
  renewalProbability: "Posibilidad ng Renewal",
  marketContext: "Konteksto ng Market",
  outputLanguage: "Wika ng Output",
  reviewLanguage: "Palitan ang Wika",
  dashboardIntro: "Pumili ng tool sa sidebar upang suriin ang claims, renewal risk, underwriting decisions, reports, at carrier strategy.",
 },
 polish: {
  overview: "Przegląd",
  profiles: "Profile ubezpieczycieli",
  upload: "Centrum przesyłania",
  exposureInputs: "Dane ekspozycji",
  submissionBuilder: "Kreator zgłoszenia",
  renewalRisk: "Ryzyko odnowienia",
  premiumForecast: "Prognoza składki",
  decision: "Decyzja underwritera",
  carrierAppetite: "Apetyt ubezpieczyciela",
  submissionReadiness: "Gotowość zgłoszenia",
  carrierMatch: "Dopasowanie ubezpieczycieli",
  summary: "Podsumowanie AI",
  memo: "Memo odnowienia",
  charts: "Wykresy",
  claims: "Roszczenia",
  totalClaims: "Łącznie roszczeń",
  openClaims: "Otwarte roszczenia",
  totalIncurred: "Łączna szkoda",
  riskLevel: "Poziom ryzyka",
  renewalProbability: "Prawdopodobieństwo odnowienia",
  marketContext: "Kontekst rynku",
  outputLanguage: "Język wyjściowy",
  reviewLanguage: "Zmień język",
  dashboardIntro: "Wybierz narzędzie z paska bocznego, aby analizować roszczenia, ryzyko odnowienia, decyzje underwritingowe, raporty i strategię ubezpieczycieli.",
 },
 russian: {
  overview: "Обзор",
  profiles: "Профили страховщиков",
  upload: "Центр загрузки",
  exposureInputs: "Данные экспозиции",
  submissionBuilder: "Конструктор заявки",
  renewalRisk: "Риск продления",
  premiumForecast: "Прогноз премии",
  decision: "Решение андеррайтера",
  carrierAppetite: "Аппетит страховщика",
  submissionReadiness: "Готовность заявки",
  carrierMatch: "Подбор страховщика",
  summary: "AI-сводка",
  memo: "Мемо продления",
  charts: "Графики",
  claims: "Убытки",
  totalClaims: "Всего убытков",
  openClaims: "Открытые убытки",
  totalIncurred: "Общий ущерб",
  riskLevel: "Уровень риска",
  renewalProbability: "Вероятность продления",
  marketContext: "Рыночный контекст",
  outputLanguage: "Язык вывода",
  reviewLanguage: "Изменить язык",
  dashboardIntro: "Выберите инструмент на боковой панели для анализа убытков, риска продления, андеррайтинговых решений, отчетов и стратегии страховщиков.",
 },
 ukrainian: {
  overview: "Огляд",
  profiles: "Профілі страховиків",
  upload: "Центр завантаження",
  exposureInputs: "Дані експозиції",
  submissionBuilder: "Конструктор подання",
  renewalRisk: "Ризик поновлення",
  premiumForecast: "Прогноз премії",
  decision: "Рішення андеррайтера",
  carrierAppetite: "Апетит страховика",
  submissionReadiness: "Готовність подання",
  carrierMatch: "Підбір страховика",
  summary: "AI-підсумок",
  memo: "Мемо поновлення",
  charts: "Графіки",
  claims: "Збитки",
  totalClaims: "Усього збитків",
  openClaims: "Відкриті збитки",
  totalIncurred: "Загальна сума",
  riskLevel: "Рівень ризику",
  renewalProbability: "Ймовірність поновлення",
  marketContext: "Ринковий контекст",
  outputLanguage: "Мова виводу",
  reviewLanguage: "Змінити мову",
  dashboardIntro: "Виберіть інструмент на бічній панелі, щоб аналізувати збитки, ризик поновлення, рішення андеррайтингу, звіти та стратегію страховиків.",
 },
 greek: {
  overview: "Επισκόπηση",
  profiles: "Προφίλ ασφαλιστών",
  upload: "Κέντρο μεταφόρτωσης",
  exposureInputs: "Στοιχεία έκθεσης",
  submissionBuilder: "Δημιουργία υποβολής",
  renewalRisk: "Κίνδυνος ανανέωσης",
  premiumForecast: "Πρόβλεψη ασφαλίστρου",
  decision: "Απόφαση underwriter",
  carrierAppetite: "Διάθεση ασφαλιστή",
  submissionReadiness: "Ετοιμότητα υποβολής",
  carrierMatch: "Αντιστοίχιση ασφαλιστών",
  summary: "Σύνοψη AI",
  memo: "Σημείωμα ανανέωσης",
  charts: "Γραφήματα",
  claims: "Απαιτήσεις",
  totalClaims: "Σύνολο απαιτήσεων",
  openClaims: "Ανοικτές απαιτήσεις",
  totalIncurred: "Σύνολο ζημιών",
  riskLevel: "Επίπεδο κινδύνου",
  renewalProbability: "Πιθανότητα ανανέωσης",
  marketContext: "Πλαίσιο αγοράς",
  outputLanguage: "Γλώσσα εξόδου",
  reviewLanguage: "Αλλαγή γλώσσας",
  dashboardIntro: "Επιλέξτε εργαλείο από την πλευρική γραμμή για ανάλυση απαιτήσεων, κινδύνου ανανέωσης, αποφάσεων underwriting, αναφορών και στρατηγικής ασφαλιστών.",
 },
 turkish: {
  overview: "Genel Bakış",
  profiles: "Sigortacı Profilleri",
  upload: "Yükleme Merkezi",
  exposureInputs: "Risk Maruziyeti Girdileri",
  submissionBuilder: "Başvuru Oluşturucu",
  renewalRisk: "Yenileme Riski",
  premiumForecast: "Prim Tahmini",
  decision: "Underwriter Kararı",
  carrierAppetite: "Sigortacı İştahı",
  submissionReadiness: "Başvuru Hazırlığı",
  carrierMatch: "Sigortacı Eşleştirme",
  summary: "AI Özeti",
  memo: "Yenileme Notu",
  charts: "Grafikler",
  claims: "Hasarlar",
  totalClaims: "Toplam Hasar",
  openClaims: "Açık Hasarlar",
  totalIncurred: "Toplam Gerçekleşen",
  riskLevel: "Risk Seviyesi",
  renewalProbability: "Yenileme Olasılığı",
  marketContext: "Pazar Bağlamı",
  outputLanguage: "Çıktı Dili",
  reviewLanguage: "Dili Değiştir",
  dashboardIntro: "Hasarları, yenileme riskini, underwriting kararlarını, raporları ve sigortacı stratejisini analiz etmek için kenar çubuğundan bir araç seçin.",
 },
 hebrew: {
  overview: "סקירה",
  profiles: "פרופילי מבטחים",
  upload: "מרכז העלאה",
  exposureInputs: "נתוני חשיפה",
  submissionBuilder: "בניית הגשה",
  renewalRisk: "סיכון חידוש",
  premiumForecast: "תחזית פרמיה",
  decision: "החלטת חתם",
  carrierAppetite: "תיאבון מבטח",
  submissionReadiness: "מוכנות הגשה",
  carrierMatch: "התאמת מבטחים",
  summary: "סיכום AI",
  memo: "מזכר חידוש",
  charts: "תרשימים",
  claims: "תביעות",
  totalClaims: "סה״כ תביעות",
  openClaims: "תביעות פתוחות",
  totalIncurred: "סה״כ נזק",
  riskLevel: "רמת סיכון",
  renewalProbability: "הסתברות חידוש",
  marketContext: "הקשר שוק",
  outputLanguage: "שפת פלט",
  reviewLanguage: "שנה שפה",
  dashboardIntro: "בחר כלי בסרגל הצד כדי לנתח תביעות, סיכון חידוש, החלטות חיתום, דוחות ואסטרטגיית מבטחים.",
 },
 swahili: {
  overview: "Muhtasari",
  profiles: "Wasifu wa Bima",
  upload: "Kituo cha Kupakia",
  exposureInputs: "Taarifa za Hatari",
  submissionBuilder: "Muundaji wa Uwasilishaji",
  renewalRisk: "Hatari ya Upyaishaji",
  premiumForecast: "Utabiri wa Ada",
  decision: "Uamuzi wa Underwriter",
  carrierAppetite: "Nia ya Kampuni ya Bima",
  submissionReadiness: "Utayari wa Uwasilishaji",
  carrierMatch: "Ulinganishaji wa Bima",
  summary: "Muhtasari wa AI",
  memo: "Memo ya Upyaishaji",
  charts: "Chati",
  claims: "Madai",
  totalClaims: "Jumla ya Madai",
  openClaims: "Madai Yaliyo Wazi",
  totalIncurred: "Jumla Iliyotokea",
  riskLevel: "Kiwango cha Hatari",
  renewalProbability: "Uwezekano wa Upyaishaji",
  marketContext: "Muktadha wa Soko",
  outputLanguage: "Lugha ya Matokeo",
  reviewLanguage: "Badilisha Lugha",
  dashboardIntro: "Chagua zana kutoka kwenye upau wa pembeni ili kuchambua madai, hatari ya upyaishaji, maamuzi ya underwriting, ripoti na mkakati wa bima.",
 },
 portuguese: {
  overview: "Visao geral",
  profiles: "Perfis de seguradoras",
  upload: "Centro de upload",
  exposureInputs: "Entradas de exposicao",
  submissionBuilder: "Criador de submissao",
  renewalRisk: "Risco de renovacao",
  premiumForecast: "Previsao de premio",
  decision: "Decisao de subscricao",
  carrierAppetite: "Apetite da seguradora",
  submissionReadiness: "Prontidao da submissao",
  carrierMatch: "Correspondencia de seguradoras",
  summary: "Resumo IA",
  memo: "Memo de renovacao",
  charts: "Graficos",
  claims: "Sinistros",
  totalClaims: "Total de sinistros",
  openClaims: "Sinistros abertos",
  totalIncurred: "Total incorrido",
  riskLevel: "Nivel de risco",
  renewalProbability: "Probabilidade de renovacao",
  marketContext: "Contexto de mercado",
  outputLanguage: "Idioma de saida",
  reviewLanguage: "Alterar idioma",
  dashboardIntro: "Selecione uma ferramenta na barra lateral para analisar sinistros, risco de renovacao, decisoes de subscricao, relatorios e estrategia de seguradoras.",
 },
};

function lossqNormalizeLanguagePreference(value: any) {
 const clean = String(value || "english").trim().toLowerCase();
 const aliases: Record<string, string> = {
  en: "english",
  fr: "french",
  es: "spanish",
  espanol: "spanish",
  español: "spanish",
  latin: "spanish",
  latina: "spanish",
  latino: "spanish",
  pt: "portuguese",
  de: "german",
  it: "italian",
  nl: "dutch",
  ar: "arabic",
  zh: "chinese",
  ja: "japanese",
  ko: "korean",
  hi: "hindi",
  pa: "punjabi",
  ur: "urdu",
  vi: "vietnamese",
  tl: "tagalog",
  filipino: "tagalog",
  pl: "polish",
  ru: "russian",
  uk: "ukrainian",
  el: "greek",
  tr: "turkish",
  he: "hebrew",
  sw: "swahili",
 };

 return aliases[clean] || clean || "english";
}

function lossqDashboardLanguageLabel(value: any) {
 const clean = lossqNormalizeLanguagePreference(value);
 return LOSSQ_LANGUAGE_LABELS[clean] || LOSSQ_LANGUAGE_LABELS[String(value || "").toLowerCase()] || "English";
}

function lossqDashboardLanguageText(language: any) {
 const clean = lossqNormalizeLanguagePreference(language);
 const selected = LOSSQ_DASHBOARD_LANGUAGE_TEXT[clean] || {};

 return {
  overview: "Overview",
  profiles: "Carrier Profiles",
  upload: "Upload Center",
  exposureInputs: "Exposure Inputs",
  submissionBuilder: "Submission Builder",
  renewalRisk: "Renewal Risk",
  premiumForecast: "Premium Forecast",
  decision: "Underwriter Decision",
  carrierAppetite: "Carrier Appetite",
  submissionReadiness: "Submission Readiness",
  carrierMatch: "Carrier Match",
  summary: "AI Summary",
  memo: "Renewal Memo",
  charts: "Charts",
  claims: "Claims",
  totalClaims: "Total Claims",
  openClaims: "Open Claims",
  totalIncurred: "Total Incurred",
  riskLevel: "Risk Level",
  renewalProbability: "Renewal Probability",
  marketContext: "Market Context",
  outputLanguage: "Language Output",
  reviewLanguage: "Change Language",
  dashboardIntro: "Select a tool from the sidebar to analyze claims, renewal risk, underwriting decisions, reports, and carrier strategy.",
  ...selected,
 };
}

function lossqCurrentUserLanguageStorageKey() {
 if (typeof window === "undefined") return "lossq_language_output_mode";

 try {
  const rawUser = localStorage.getItem("lossq_user");
  const user = rawUser ? JSON.parse(rawUser) : {};
  const userId = user?.id || user?.user_id || "";
  const email = String(user?.email || user?.user_email || "").trim().toLowerCase();
  return userId || email
   ? `lossq_language_output_mode:${userId || email}`
   : "lossq_language_output_mode";
 } catch {
  return "lossq_language_output_mode";
 }
}

function lossqReadLanguagePreference() {
 if (typeof window === "undefined") return "english";

 try {
  return lossqNormalizeLanguagePreference(
   localStorage.getItem(lossqCurrentUserLanguageStorageKey()) ||
    localStorage.getItem("lossq_language_output_mode") ||
    "english"
  );
 } catch {
  return "english";
 }
}



// LOSSQ_SIMPLIFY_UPLOAD_SUCCESS_MESSAGE_V1
function lossqSimplifyUploadSuccessMessage(value: any) {
 const raw = String(value ?? "");
 const lower = raw.toLowerCase();

 const looksLikeUploadSuccess =
  lower.includes("upload complete") ||
  lower.includes("upload successful") ||
  lower.includes("v2 parser") ||
  lower.includes("new file") ||
  lower.includes("saved_claim") ||
  (lower.includes("saved") && lower.includes("claim") && lower.includes("upload"));

 const looksLikeFailure =
  lower.includes("upload failed") ||
  lower.includes("failed") ||
  lower.includes("error");

 if (looksLikeUploadSuccess && !looksLikeFailure) {
  return "Upload successful.";
 }

 return raw;
}


// LOSSQ_CARRIER_APPETITE_HUMANIZED_PROFILE_GUARD_V1
function lossqCarrierAppetiteClean(value: any) {
 return String(value ?? "").replace(/\s+/g, " ").trim();
}

function lossqCarrierAppetiteNumber(value: any) {
 const raw = lossqCarrierAppetiteClean(value)
  .replace(/[$,]/g, "")
  .replace("(", "-")
  .replace(")", "");

 const parsed = Number(raw);

 if (Number.isFinite(parsed)) {
  return parsed;
 }

 return 0;
}

function lossqCarrierAppetiteMoney(value: any) {
 return `$${Math.round(lossqCarrierAppetiteNumber(value)).toLocaleString()}`;
}

function lossqCarrierAppetiteClaimIncurred(claim: any) {
 const direct = lossqCarrierAppetiteNumber(
  claim?.total_incurred ||
   claim?.incurred ||
   claim?.total ||
   claim?.gross_incurred ||
   claim?.amount
 );

 if (direct > 0) {
  return direct;
 }

 return (
  lossqCarrierAppetiteNumber(claim?.paid || claim?.paid_amount) +
  lossqCarrierAppetiteNumber(claim?.reserve || claim?.reserve_amount)
 );
}

function lossqCarrierAppetiteClaimReserve(claim: any) {
 return lossqCarrierAppetiteNumber(
  claim?.reserve ||
   claim?.reserve_amount ||
   claim?.outstanding_reserve ||
   claim?.case_reserve
 );
}

function lossqCarrierAppetiteLine(claim: any) {
 return lossqCarrierAppetiteClean(
  claim?.line_of_business ||
   claim?.claim_type ||
   claim?.policy_type ||
   claim?.coverage ||
   claim?.line ||
   "Unknown line"
 );
}

function lossqCarrierAppetiteStatus(claim: any) {
 return lossqCarrierAppetiteClean(claim?.status || claim?.claim_status || claim?.claimStatus);
}

function lossqCarrierAppetiteOpenClaim(claim: any) {
 const status = lossqCarrierAppetiteStatus(claim).toLowerCase();

 if (status.includes("open")) {
  return true;
 }

 if (status.includes("pending")) {
  return true;
 }

 if (status.includes("active")) {
  return true;
 }

 if (lossqCarrierAppetiteClaimReserve(claim) > 0) {
  return true;
 }

 return false;
}

function lossqCarrierAppetiteSafeClaims(claimsLike: any[] = []) {
 if (!Array.isArray(claimsLike)) {
  return [];
 }

 return claimsLike.filter((claim: any) => {
  if (!claim || typeof claim !== "object") {
   return false;
  }

  const claimNumber = lossqCarrierAppetiteClean(
   claim?.claim_number ||
    claim?.claimNumber ||
    claim?.claim_no ||
    claim?.id
  );

  const line = lossqCarrierAppetiteLine(claim);
  const incurred = lossqCarrierAppetiteClaimIncurred(claim);

  if (claimNumber) {
   return true;
  }

  if (line && line !== "Unknown line") {
   return true;
  }

  if (incurred > 0) {
   return true;
  }

  return false;
 });
}

function lossqCarrierAppetitePolicyLines(policiesLike: any[] = []) {
 if (!Array.isArray(policiesLike)) {
  return [];
 }

 const lines = policiesLike
  .map((policy: any) =>
   lossqCarrierAppetiteClean(
    policy?.line_of_business ||
     policy?.policy_type ||
     policy?.coverage ||
     policy?.line
   )
  )
  .filter(Boolean);

 return Array.from(new Set(lines));
}

function lossqCarrierAppetiteHasUsableProfile(profileLike: any, claimsLike: any[] = [], policiesLike: any[] = []) {
 const profileText = [
  profileLike?.business_name,
  profileLike?.named_insured,
  profileLike?.insured_name,
  profileLike?.account_number,
  profileLike?.customer_number,
  profileLike?.policy_number,
  profileLike?.carrier_name,
  profileLike?.writing_carrier,
  profileLike?.business_description,
  profileLike?.operations,
  profileLike?.scope_of_work,
 ].map(lossqCarrierAppetiteClean).filter(Boolean).join(" ");

 if (profileText) {
  return true;
 }

 if (lossqCarrierAppetiteSafeClaims(claimsLike).length > 0) {
  return true;
 }

 if (lossqCarrierAppetitePolicyLines(policiesLike).length > 0) {
  return true;
 }

 return false;
}

function lossqCarrierAppetiteScoreDisplay(appetiteLike: any) {
 const score =
  appetiteLike?.carrier_appetite_score ??
  appetiteLike?.appetite_score ??
  appetiteLike?.marketability_score;

 if (score !== undefined && score !== null && score !== "") {
  return `${score}/100`;
 }

 return "-";
}

function lossqCarrierAppetiteLevelDisplay(appetiteLike: any) {
 return lossqCarrierAppetiteClean(
  appetiteLike?.carrier_appetite_level ||
   appetiteLike?.appetite_level ||
   appetiteLike?.market_appetite ||
   appetiteLike?.appetite ||
   "Not rated"
 );
}

function lossqCarrierAppetiteHumanizedSummary(profileLike: any, claimsLike: any[] = [], policiesLike: any[] = [], appetiteLike: any = {}) {
 const businessName =
  lossqCarrierAppetiteClean(profileLike?.business_name) ||
  lossqCarrierAppetiteClean(profileLike?.named_insured) ||
  lossqCarrierAppetiteClean(profileLike?.insured_name) ||
  "this account";

 const claimRows = lossqCarrierAppetiteSafeClaims(claimsLike);
 const openClaims = claimRows.filter(lossqCarrierAppetiteOpenClaim);
 const totalIncurred = claimRows.reduce((sum: number, claim: any) => sum + lossqCarrierAppetiteClaimIncurred(claim), 0);
 const totalReserve = claimRows.reduce((sum: number, claim: any) => sum + lossqCarrierAppetiteClaimReserve(claim), 0);
 const policyLines = lossqCarrierAppetitePolicyLines(policiesLike);
 const score = lossqCarrierAppetiteScoreDisplay(appetiteLike);
 const level = lossqCarrierAppetiteLevelDisplay(appetiteLike);

 if (claimRows.length === 0) {
  return `${businessName} has a profile started, but carrier appetite should not be treated as market-ready until validated claim rows are attached. Add or select the loss run so LossQ can explain which markets are likely to lean in, which ones may push back, and what the broker needs to package before release.`;
 }

 const lineSummaryMap: Record<string, number> = {};
 claimRows.forEach((claim: any) => {
  const line = lossqCarrierAppetiteLine(claim);
  lineSummaryMap[line] = (lineSummaryMap[line] || 0) + 1;
 });

 const lineSummary = Object.entries(lineSummaryMap)
  .map(([line, count]) => `${count} ${line}`)
  .join(", ");

 let opening = `${businessName} should be positioned to carriers based on the actual loss story, not a generic appetite label.`;

 if (score !== "-") {
  opening += ` LossQ currently reads the account at ${score} with a ${level} appetite posture.`;
 }

 return `${opening} The file shows ${claimRows.length} claim(s), ${openClaims.length} open claim(s), ${lossqCarrierAppetiteMoney(totalIncurred)} total incurred, and ${lossqCarrierAppetiteMoney(totalReserve)} in reserves. ${lineSummary ? `The loss activity is concentrated across ${lineSummary}. ` : ""}${policyLines.length ? `The policy schedule includes ${policyLines.join(", ")}. ` : ""}Carrier appetite should be explained around whether the losses are isolated, whether open reserves are controlled, and what documentation the broker can provide before approaching markets.`;
}

function lossqCarrierAppetiteTargets(profileLike: any, claimsLike: any[] = [], policiesLike: any[] = [], appetiteLike: any = {}) {
 const claimRows = lossqCarrierAppetiteSafeClaims(claimsLike);
 const openClaims = claimRows.filter(lossqCarrierAppetiteOpenClaim).length;
 const totalIncurred = claimRows.reduce((sum: number, claim: any) => sum + lossqCarrierAppetiteClaimIncurred(claim), 0);

 const backendTargets = Array.isArray(appetiteLike?.best_fit_carriers)
  ? appetiteLike.best_fit_carriers
  : [];

 if (backendTargets.length > 0) {
  return backendTargets.map((item: any) => {
   if (typeof item === "string") {
    return `Consider ${item} only if the submission includes updated loss runs, open-claim status, and a clear account narrative.`;
   }

   const name = lossqCarrierAppetiteClean(item?.carrier || item?.name || item?.market || "Recommended market");
   const reason = lossqCarrierAppetiteClean(item?.reason || item?.fit_reason || item?.notes);

   if (reason) {
    return `${name}: ${reason}`;
   }

   return `${name}: Review as a possible fit after claim documentation and exposure support are attached.`;
  });
 }

 const policyLines = lossqCarrierAppetitePolicyLines(policiesLike);
 const lineText = policyLines.join(" ").toLowerCase();
 const targets: string[] = [];

 if (openClaims > 0 || totalIncurred >= 100000) {
  targets.push("Start with incumbent, regional, program, or specialty markets that are comfortable reviewing claim detail instead of declining on loss count alone.");
 } else {
  targets.push("Standard and regional markets may be approachable if the submission clearly explains the claims and shows current exposure information.");
 }

 if (lineText.includes("workers") || lineText.includes("wc")) {
  targets.push("For workers compensation, target markets that will review return-to-work controls, safety training, payroll accuracy, and open medical reserve status.");
 }

 if (lineText.includes("auto") || lineText.includes("cargo") || lineText.includes("truck")) {
  targets.push("For auto or cargo exposure, target markets that will review driver controls, maintenance, routing, cargo handling, and loss-prevention changes.");
 }

 if (lineText.includes("general") || lineText.includes("liability") || lineText.includes("bop") || lineText.includes("property")) {
  targets.push("For GL, BOP, or property exposure, target markets that will review premises controls, incident documentation, repairs, inspections, and risk-control improvements.");
 }

 return targets.slice(0, 6);
}

function lossqCarrierAppetitePushback(claimsLike: any[] = [], appetiteLike: any = {}) {
 const claimRows = lossqCarrierAppetiteSafeClaims(claimsLike);
 const openClaims = claimRows.filter(lossqCarrierAppetiteOpenClaim);
 const totalReserve = claimRows.reduce((sum: number, claim: any) => sum + lossqCarrierAppetiteClaimReserve(claim), 0);
 const totalIncurred = claimRows.reduce((sum: number, claim: any) => sum + lossqCarrierAppetiteClaimIncurred(claim), 0);
 const concerns: string[] = [];

 if (Array.isArray(appetiteLike?.carrier_concerns)) {
  appetiteLike.carrier_concerns.forEach((item: any) => {
   const clean = lossqCarrierAppetiteClean(item);
   if (clean) {
    concerns.push(clean);
   }
  });
 }

 if (openClaims.length > 0) {
  concerns.push(`Carriers will ask for current adjuster notes and expected closure timing on ${openClaims.length} open claim(s).`);
 }

 if (totalReserve > 0) {
  concerns.push(`Outstanding reserves of ${lossqCarrierAppetiteMoney(totalReserve)} need explanation before the file is released broadly.`);
 }

 if (totalIncurred >= 100000) {
  concerns.push(`Total incurred losses of ${lossqCarrierAppetiteMoney(totalIncurred)} may create pricing pressure or narrower market appetite.`);
 }

 if (concerns.length === 0) {
  concerns.push("Carrier pushback should be reviewed after loss runs and exposure inputs are attached.");
 }

 return Array.from(new Set(concerns)).slice(0, 7);
}

function lossqCarrierAppetitePlacementStrategy(profileLike: any, claimsLike: any[] = [], appetiteLike: any = {}) {
 const businessName =
  lossqCarrierAppetiteClean(profileLike?.business_name) ||
  lossqCarrierAppetiteClean(profileLike?.named_insured) ||
  lossqCarrierAppetiteClean(profileLike?.insured_name) ||
  "the insured";

 const backendStrategy = lossqCarrierAppetiteClean(appetiteLike?.market_strategy || appetiteLike?.placement_summary);

 const claimRows = lossqCarrierAppetiteSafeClaims(claimsLike);
 const openClaims = claimRows.filter(lossqCarrierAppetiteOpenClaim);

 if (claimRows.length === 0) {
  return `${businessName} should not be marketed from this tab yet. Upload or select a profile with validated loss data first, then use Carrier Appetite to decide which markets deserve the first look.`;
 }

 if (backendStrategy && !backendStrategy.toLowerCase().includes("insufficient")) {
  return backendStrategy;
 }

 if (openClaims.length > 0) {
  return `Market ${businessName} with a controlled release strategy. Start with markets most likely to tolerate open losses, attach current loss runs, explain every open reserve, and avoid broad preferred-market release until the broker has claim status notes.`;
 }

 return `Market ${businessName} with a clean account narrative, current loss runs, exposure support, and claim-by-claim explanations. Lead with why the account is controllable instead of relying on a generic appetite score.`;
}


type AnyObject = Record<string, any>;

type ToolKey =
 | "overview"
 | "profiles"
 | "upload"
 | "exposure-inputs"
 | "renewal-risk"
 | "decision"
 | "carrier-appetite"
 | "submission-readiness"
 | "carrier-match"
 | "premium-forecast"
 | "submission-builder"
 | "summary"
 | "memo"
 | "charts"
 | "claims";

async function safeJson(res: Response) {
 try {
  return await res.json();
 } catch {
  return null;
 }
}

// LOSSQ_DASHBOARD_STARTUP_FETCH_TIMEOUT_V1
async function lossqFetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}, timeoutMs = 8000) {
 const controller = new AbortController();
 const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

 try {
  return await fetch(input, {
   ...init,
   signal: init.signal || controller.signal,
  });
 } finally {
  window.clearTimeout(timeout);
 }
}

function objectToChartData(data: Record<string, number>) {
 return Object.entries(data || {}).map(([name, value]) => ({
  name,
  value: Number(value || 0),
 }));
}


function isBadPolicyNumberValue(value: any) {
 const cleaned = normalizePolicyNumber(value);

 if (!cleaned) return true;

 const badValues = new Set([
  "LINE-COVERAGE",
  "LINECOVERAGE",
  "POLICY",
  "POLICYNUMBER",
  "POLICY-NUMBER",
  "ACCOUNTNUMBER",
  "ACCOUNT-NUMBER",
  "EXPOSUREBASIS",
  "EXPOSURE-BASIS",
  "CURRENT-PREMIUM",
  "EXPIRING-PREMIUM",
  "TARGET-RENEWAL",
 ]);

 if (badValues.has(cleaned)) return true;

 if (cleaned.includes("COVERAGE") && !/\d/.test(cleaned)) return true;

 return false;
}

function chooseSafePolicyNumber(...values: any[]) {
 for (const value of values) {
  const cleaned = normalizePolicyNumber(value);
  if (cleaned && !isBadPolicyNumberValue(cleaned)) {
   return cleaned;
  }
 }

 return "";
}


function getEvaluationDateFromExpiration(expirationDate: any) {
 const raw = String(expirationDate || "").trim();

 if (!raw) return "";

 const parsed = new Date(raw);

 if (Number.isNaN(parsed.getTime())) return "";

 parsed.setMonth(parsed.getMonth() - 3);

 return parsed.toISOString().slice(0, 10);
}


function normalizeDateInput(value: any) {
 const raw = String(value || "").trim();

 if (!raw) return "";

 const isoMatch = raw.match(/\b((?:19|20)\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
 if (isoMatch) {
  const [, yyyy, mm, dd] = isoMatch;
  return `${yyyy}-${String(Number(mm)).padStart(2, "0")}-${String(Number(dd)).padStart(2, "0")}`;
 }

 const usMatch = raw.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
 if (usMatch) {
  const [, mm, dd, yearValue] = usMatch;
  let yyyy = Number(yearValue);

  if (yyyy < 100) {
   yyyy += yyyy < 70 ? 2000 : 1900;
  }

  return `${yyyy}-${String(Number(mm)).padStart(2, "0")}-${String(Number(dd)).padStart(2, "0")}`;
 }

 return raw;
}



// LOSSQ_FRONTEND_UNIVERSAL_WRITING_CARRIER_DISPLAY_V2
function lossqFrontendCarrierDisplayCleanV2(value: any) {
 const clean = String(value ?? "").replace(/\s+/g, " ").trim();
 if (/sample data only|not an actual insurance record/i.test(clean)) return "";
 return clean;
}

function lossqFrontendLooksLikeCarrierFamilyAliasV2(value: any) {
 const clean = lossqFrontendCarrierDisplayCleanV2(value).toLowerCase();

 if (!clean) return true;

 if (
  clean.includes("carrier family") ||
  clean.includes("market family") ||
  clean.includes("appetite group") ||
  clean.includes("alias")
 ) {
  return true;
 }

 if (clean.includes(" / ")) {
  return true;
 }

 return false;
}

function lossqFrontendUploadedWritingCarrierV2(...sources: any[]) {
 const exactKeys = [
  "document_writing_carrier",
  "documentWritingCarrier",
  "uploaded_writing_carrier",
  "uploadedWritingCarrier",
  "source_writing_carrier",
  "sourceWritingCarrier",
  "loss_run_writing_carrier",
  "lossRunWritingCarrier",
 ];

 const regularKeys = [
  "writing_carrier",
  "writingCarrier",
  "carrier_name",
  "carrierName",
  "carrier",
 ];

 const readValue = (source: any, keys: string[]) => {
  if (!source || typeof source !== "object") return "";

  for (const key of keys) {
   const value = lossqFrontendCarrierDisplayCleanV2(source?.[key]);
   if (value && value !== "-") return value;
  }

  return "";
 };

 for (const source of sources) {
  const exact = readValue(source, exactKeys);
  if (exact) return exact;
 }

 for (const source of sources) {
  const regular = readValue(source, regularKeys);
  if (regular && !lossqFrontendLooksLikeCarrierFamilyAliasV2(regular)) {
   return regular;
  }
 }

 for (const source of sources) {
  const fallback = readValue(source, regularKeys);
  if (fallback) return fallback;
 }

 return "";
}

function lossqFrontendCarrierFromPoliciesV2(rows: any[] = []) {
 if (!Array.isArray(rows)) return "";

 for (const row of rows) {
  const carrier = lossqFrontendUploadedWritingCarrierV2(row);
  if (carrier) return carrier;
 }

 return "";
}


// LOSSQ_FRONTEND_MARKET_SCOPED_DATE_DISPLAY_V1
const lossqFrontendCanadianRegulatorsV1: Record<string, string> = {
 AB: "Alberta Superintendent of Insurance",
 BC: "BCFSA",
 MB: "FIRB",
 NB: "FCNB",
 NL: "Digital Government and Service NL",
 NS: "Nova Scotia Office of the Superintendent of Insurance",
 NT: "Northwest Territories Superintendent of Insurance",
 NU: "Nunavut Superintendent of Insurance",
 ON: "FSRA",
 PE: "PEI Superintendent of Insurance",
 QC: "AMF",
 SK: "Saskatchewan Superintendent of Insurance",
 YT: "Yukon Superintendent of Insurance",
};

const lossqFrontendCanadianProvinceNamesV1: Record<string, string> = {
 alberta: "AB",
 britishcolumbia: "BC",
 "british columbia": "BC",
 manitoba: "MB",
 newbrunswick: "NB",
 "new brunswick": "NB",
 newfoundlandandlabrador: "NL",
 "newfoundland and labrador": "NL",
 novascotia: "NS",
 "nova scotia": "NS",
 northwestterritories: "NT",
 "northwest territories": "NT",
 nunavut: "NU",
 ontario: "ON",
 princeedwardisland: "PE",
 "prince edward island": "PE",
 pei: "PE",
 quebec: "QC",
 "québec": "QC",
 saskatchewan: "SK",
 yukon: "YT",
};

function lossqFrontendCleanDisplayTextV1(value: any) {
 return String(value ?? "").replace(/\s+/g, " ").trim();
}

function lossqFrontendProvinceCodeV1(value: any) {
 const raw = lossqFrontendCleanDisplayTextV1(value);
 if (!raw) return "";

 const upper = raw.toUpperCase();
 if (lossqFrontendCanadianRegulatorsV1[upper]) return upper;

 const clean = raw.toLowerCase().replace(/[^a-zà-ÿ]+/g, " ").trim();
 const compact = clean.replace(/\s+/g, "");

 return lossqFrontendCanadianProvinceNamesV1[clean] || lossqFrontendCanadianProvinceNamesV1[compact] || "";
}

function lossqFrontendCollectStringsV1(source: any, values: string[] = []) {
 if (!source) return values;

 if (Array.isArray(source)) {
  source.forEach((item) => lossqFrontendCollectStringsV1(item, values));
  return values;
 }

 if (typeof source === "object") {
  Object.values(source).forEach((item) => {
   if (typeof item === "string" || typeof item === "number") {
    values.push(String(item));
   } else if (item && typeof item === "object") {
    lossqFrontendCollectStringsV1(item, values);
   }
  });
  return values;
 }

 values.push(String(source));
 return values;
}

function lossqFrontendProvinceFromPolicyOrClaimV1(...sources: any[]) {
 const values = sources.flatMap((source) => lossqFrontendCollectStringsV1(source, []));
 const provinceCodes = new Set(Object.keys(lossqFrontendCanadianRegulatorsV1));

 for (const value of values) {
  const match = String(value || "").toUpperCase().match(/\b([A-Z]{2})[-_][A-Z0-9]{2,}/);
  if (match && provinceCodes.has(match[1])) {
   return match[1];
  }
 }

 return "";
}

function lossqFrontendCanadaOrDDMMDateMarketV1(profileLike: any, policiesLike: any[] = [], claimsLike: any[] = []) {
 const marketContext = profileLike?.market_context || profileLike?.marketContext || {};
 const text = [
  profileLike?.country,
  profileLike?.market,
  profileLike?.market_country,
  profileLike?.marketCountry,
  profileLike?.country_market,
  profileLike?.countryMarket,
  marketContext?.country,
  marketContext?.market,
  profileLike?.currency,
  profileLike?.default_currency,
  profileLike?.defaultCurrency,
  marketContext?.currency,
  profileLike?.date_format,
  profileLike?.dateFormat,
  profileLike?.market_date_format,
  profileLike?.marketDateFormat,
  marketContext?.date_format,
  marketContext?.dateFormat,
  profileLike?.carrier_name,
  profileLike?.writing_carrier,
  profileLike?.carrier,
 ].map(lossqFrontendCleanDisplayTextV1).join(" ").toLowerCase();

 if (text.includes("canada") || /\bcad\b/i.test(text)) return true;
 if (text.includes("dd/mm/yyyy") || text.includes("yyyy/dd/mm")) return true;
 if (/intact|aviva canada|wawanesa|northbridge|definity|economical|lloyd|chubb canada|zurich canada|cna canada|co-operators|gore mutual|heartland/.test(text)) return true;

 const province = lossqFrontendProvinceCodeV1(
  profileLike?.province_code ||
   profileLike?.provinceCode ||
   profileLike?.state_province ||
   profileLike?.stateProvince ||
   profileLike?.province ||
   marketContext?.province_code ||
   marketContext?.provinceCode ||
   marketContext?.state_province ||
   marketContext?.stateProvince ||
   marketContext?.province
 );

 if (province) return true;

 return Boolean(lossqFrontendProvinceFromPolicyOrClaimV1(profileLike, policiesLike, claimsLike));
}

function lossqFrontendYYYYDDMMV1(value: any) {
 const raw = lossqFrontendCleanDisplayTextV1(value);
 if (!raw) return "";

 const monthMap: Record<string, string> = {
  jan: "01", january: "01",
  feb: "02", february: "02",
  mar: "03", march: "03",
  apr: "04", april: "04",
  may: "05",
  jun: "06", june: "06",
  jul: "07", july: "07",
  aug: "08", august: "08",
  sep: "09", sept: "09", september: "09",
  oct: "10", october: "10",
  nov: "11", november: "11",
  dec: "12", december: "12",
 };

 const emit = (dayValue: any, monthValue: any, yearValue: any) => {
  const day = Number(dayValue);
  const month = Number(monthValue);
  let year = Number(yearValue);

  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) return raw;
  if (year < 100) year += year < 50 ? 2000 : 1900;
  if (day < 1 || day > 31 || month < 1 || month > 12) return raw;

  return `${String(year).padStart(4, "0")}/${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
 };

 let match = raw.match(/^\s*(\d{4})\/(\d{1,2})\/(\d{1,2})\s*$/);
 if (match) return `${String(match[1]).padStart(4, "0")}/${String(match[2]).padStart(2, "0")}/${String(match[3]).padStart(2, "0")}`;

 match = raw.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
 if (match) return emit(match[3], match[2], match[1]);

 match = raw.match(/\b([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?[,]?\s+(\d{2,4})\b/i);
 if (match) {
  const month = monthMap[match[1].toLowerCase()];
  return month ? emit(match[2], month, match[3]) : raw;
 }

 match = raw.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})[,]?\s+(\d{2,4})\b/i);
 if (match) {
  const month = monthMap[match[2].toLowerCase()];
  return month ? emit(match[1], month, match[3]) : raw;
 }

 match = raw.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
 if (match) {
  const first = Number(match[1]);
  const second = Number(match[2]);
  if (first <= 12 && second > 12) return emit(second, first, match[3]);
  return emit(first, second, match[3]);
 }

 return raw;
}

function lossqFrontendDateForMarketV1(value: any, profileLike: any, policiesLike: any[] = [], claimsLike: any[] = []) {
  const raw = lossqFrontendCleanDisplayTextV1(value);
  if (!raw) return "";

  if (lossqFrontendCanadaOrDDMMDateMarketV1(profileLike, policiesLike, claimsLike)) {
   return lossqFrontendYYYYDDMMV1(raw);
  }

  return lossqUsDashboardDisplayDateV1(raw, {
   ...(profileLike || {}),
   policies: policiesLike,
   claims: claimsLike,
  }) || raw;
}

function lossqFrontendCanadaRegionForMarketV1(currentRegion: any, profileLike: any, marketContextLike: any, policiesLike: any[] = [], claimsLike: any[] = []) {
 const explicitProvince = lossqFrontendProvinceCodeV1(
  profileLike?.province_code ||
   profileLike?.provinceCode ||
   profileLike?.state_province ||
   profileLike?.stateProvince ||
   profileLike?.province ||
   marketContextLike?.province_code ||
   marketContextLike?.provinceCode ||
   marketContextLike?.state_province ||
   marketContextLike?.stateProvince ||
   marketContextLike?.province
 );

 if (explicitProvince) return explicitProvince;

 const derivedProvince = lossqFrontendProvinceFromPolicyOrClaimV1(profileLike, policiesLike, claimsLike);
 if (derivedProvince) return derivedProvince;

 return lossqFrontendProvinceCodeV1(currentRegion) || lossqFrontendCleanDisplayTextV1(currentRegion);
}

function lossqFrontendCanadaRegulatorForMarketV1(currentRegulator: any, regionCode: any) {
 const provinceCode = lossqFrontendProvinceCodeV1(regionCode);
 if (provinceCode && lossqFrontendCanadianRegulatorsV1[provinceCode]) {
  return lossqFrontendCanadianRegulatorsV1[provinceCode];
 }

 return lossqFrontendCleanDisplayTextV1(currentRegulator);
}


// LOSSQ_PREFER_UPLOAD_VALUATION_DATE_V1

// LOSSQ_UNIVERSAL_UPLOAD_DATE_MERGE_V1
function lossqFlatDateKey(value: any) {
 return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function lossqUniversalDateKind(key: any) {
 const clean = lossqFlatDateKey(key);

 const effectiveKeys = new Set([
  "policyeffectivedate",
  "policyeffdate",
  "effectivedate",
  "effdate",
  "policyinceptiondate",
  "inceptiondate",
  "policyperiodstart",
  "periodstart",
 ]);

 const expirationKeys = new Set([
  "policyexpirationdate",
  "policyexpdate",
  "policyexpirydate",
  "expirationdate",
  "expdate",
  "expirydate",
  "policyperiodend",
  "periodend",
 ]);

 const valuationKeys = new Set([
  "valuationdate",
  "valuedate",
  "evaluationdate",
  "asofdate",
  "reportdate",
  "lossrunvaluationdate",
  "lossrunasofdate",
  "valuedasof",
  "valuedasofdate",
 ]);

 if (effectiveKeys.has(clean)) return "effective_date";
 if (expirationKeys.has(clean)) return "expiration_date";
 if (valuationKeys.has(clean)) return "valuation_date";

 if (clean.includes("effective") && clean.includes("date")) return "effective_date";
 if (clean.includes("expiration") && clean.includes("date")) return "expiration_date";
 if (clean.includes("expiry") && clean.includes("date")) return "expiration_date";
 if (clean.includes("valuation") && clean.includes("date")) return "valuation_date";
 if (clean.includes("evaluation") && clean.includes("date")) return "valuation_date";
 if (clean.includes("asof") && clean.includes("date")) return "valuation_date";

 return "";
}

function lossqScanUniversalUploadDates(value: any, found: any = {}) {
 if (!found.effective_date) found.effective_date = "";
 if (!found.expiration_date) found.expiration_date = "";
 if (!found.valuation_date) found.valuation_date = "";

 if (!value) return found;

 if (Array.isArray(value)) {
  value.forEach((item) => lossqScanUniversalUploadDates(item, found));
  return found;
 }

 if (typeof value === "object") {
  Object.entries(value).forEach(([key, item]) => {
   const kind = lossqUniversalDateKind(key);
   const cleanDate = normalizeDateInput(item);

   if (kind && cleanDate && !found[kind]) {
    found[kind] = cleanDate;
   }

   if (item && typeof item === "object") {
    lossqScanUniversalUploadDates(item, found);
   }
  });
 }

 return found;
}

function getUniversalUploadPolicyDates(...sources: any[]) {
 const found = {
  effective_date: "",
  expiration_date: "",
  valuation_date: "",
 };

 sources.forEach((source) => lossqScanUniversalUploadDates(source, found));

 return found;
}


// LOSSQ_EXACT_UPLOAD_DATE_FORCE_MERGE_V1
function lossqDateMergeValue(...values: any[]) {
 for (const value of values) {
  const clean = normalizeDateInput(value);
  if (clean) return clean;
 }
 return "";
}

function lossqForceDatesOntoPolicyRows(rows: any[], dateSource: any) {
 const sourceEffective = lossqDateMergeValue(
  dateSource?.effective_date,
  dateSource?.policy_effective_date,
  dateSource?.["Policy Effective Date"],
  dateSource?.["Effective Date"]
 );

 const sourceExpiration = lossqDateMergeValue(
  dateSource?.expiration_date,
  dateSource?.policy_expiration_date,
  dateSource?.["Policy Expiration Date"],
  dateSource?.["Expiration Date"]
 );

 const sourceValuation = lossqDateMergeValue(
  dateSource?.valuation_date,
  dateSource?.evaluation_date,
  dateSource?.loss_run_valuation_date,
  dateSource?.["Valuation Date"],
  dateSource?.["Evaluation Date"],
  dateSource?.["As Of Date"],
  dateSource?.["Report Date"]
 );

 return (Array.isArray(rows) ? rows : []).map((row: any) => {
  const rowEffective = lossqDateMergeValue(
   row?.effective_date,
   row?.policy_effective_date,
   row?.effectiveDate,
   row?.effective,
   row?.["Policy Effective Date"],
   row?.["Effective Date"],
   sourceEffective
  );

  const rowExpiration = lossqDateMergeValue(
   row?.expiration_date,
   row?.policy_expiration_date,
   row?.expirationDate,
   row?.expiration,
   row?.expiry_date,
   row?.["Policy Expiration Date"],
   row?.["Expiration Date"],
   sourceExpiration
  );

  const rowValuation = lossqDateMergeValue(
   row?.valuation_date,
   row?.evaluation_date,
   row?.loss_run_valuation_date,
   row?.["Valuation Date"],
   row?.["Evaluation Date"],
   row?.["As Of Date"],
   row?.["Report Date"],
   sourceValuation
  );

  return {
  ...(row || {}),
   effective_date: rowEffective,
   policy_effective_date: rowEffective,
   expiration_date: rowExpiration,
   policy_expiration_date: rowExpiration,
   valuation_date: rowValuation,
   evaluation_date: rowValuation,
   loss_run_valuation_date: rowValuation,
  };
 });
}


// LOSSQ_UNIVERSAL_EVALUATION_DATE_DISPLAY_V1
function lossqAnyEvaluationDate(row: any) {
 return normalizeDateInput(
  row?.evaluation_date ||
   row?.valuation_date ||
   row?.loss_run_valuation_date ||
   row?.valuationDate ||
   row?.["Evaluation Date"] ||
   row?.["Valuation Date"] ||
   row?.["As Of Date"] ||
   row?.["Report Date"] ||
   row?.as_of_date ||
   row?.report_date ||
   ""
 );
}

function lossqFirstPolicyEvaluationDate(rows: any[]) {
 return (Array.isArray(rows) ? rows : [])
 .map((row) => lossqAnyEvaluationDate(row))
 .find(Boolean) || "";
}


// LOSSQ_UNIVERSAL_DATE_DISPLAY_REPAIR_V1
function lossqAnyEffectiveDate(row: any) {
 return normalizeDateInput(
  row?.effective_date ||
   row?.policy_effective_date ||
   row?.policyEffectiveDate ||
   row?.["Policy Effective Date"] ||
   row?.["Effective Date"] ||
   row?.effective ||
   row?.eff_date ||
   row?.inception_date ||
   row?.policy_period_start ||
   ""
 );
}

function lossqAnyExpirationDate(row: any) {
 return normalizeDateInput(
  row?.expiration_date ||
   row?.policy_expiration_date ||
   row?.policyExpirationDate ||
   row?.["Policy Expiration Date"] ||
   row?.["Expiration Date"] ||
   row?.expiration ||
   row?.expiry_date ||
   row?.exp_date ||
   row?.policy_period_end ||
   ""
 );
}

function lossqFirstPolicyEffectiveDate(rows: any[]) {
 return (Array.isArray(rows) ? rows : [])
 .map((row) => lossqAnyEffectiveDate(row))
 .find(Boolean) || "";
}

function lossqFirstPolicyExpirationDate(rows: any[]) {
 return (Array.isArray(rows) ? rows : [])
 .map((row) => lossqAnyExpirationDate(row))
 .find(Boolean) || "";
}


// LOSSQ_STRICT_POLICY_SCHEDULE_DISPLAY_GATE_V1
function lossqStrictPolicyKey(value: any) {
 return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function lossqStrictText(value: any) {
 return String(value || "").replace(/\s+/g, " ").trim();
}

function lossqStrictPolicyNumber(row: any) {
 return lossqStrictText(
  row?.policy_number ||
   row?.policyNumber ||
   row?.policy_no ||
   row?.policy ||
   row?.main_policy ||
   ""
 );
}

function lossqStrictPolicyLine(row: any) {
 return lossqStrictText(
  row?.policy_type ||
   row?.line_of_business ||
   row?.line_coverage ||
   row?.coverage ||
   row?.line ||
   row?.lob ||
   ""
 );
}

function lossqStrictIsGenericLine(value: any) {
 const clean = lossqStrictText(value).toLowerCase();
 return ["", "policy", "policies", "coverage", "line", "line of business", "unknown", "n/a", "none", "-", "open", "closed", "pending"].includes(clean);
}

function lossqStrictDateLike(value: any) {
 const raw = lossqStrictText(value);
 return /\b(?:19|20)\d{2}[-/]\d{1,2}[-/]\d{1,2}\b/.test(raw) || /\b\d{1,2}\/\d{1,2}\/(?:\d{2}|\d{4})\b/.test(raw);
}

function lossqStrictMoneyLike(value: any) {
 return /^\(?\$?\s*\d[\d,]*(?:\.\d+)?\)?$/.test(lossqStrictText(value));
}

function lossqStrictLooksLikeClaimRow(row: any) {
 if (!row || typeof row !== "object") return false;

 const claimNumber = lossqStrictText(row?.claim_number || row?.claimNumber || row?.claim_no || row?.claim || row?.loss_number);
 const status = lossqStrictText(row?.status).toLowerCase();
 const cause = lossqStrictText(row?.cause_of_loss || row?.loss_description || row?.description);
 const paid = lossqStrictText(row?.paid || row?.paid_amount);
 const reserve = lossqStrictText(row?.reserve || row?.reserve_amount);

 return Boolean(
  claimNumber ||
   cause ||
   paid ||
   reserve ||
   ["open", "closed", "pending", "reopened", "reopen"].includes(status)
 );
}

function lossqStrictPolicyRowValid(row: any) {
 if (!row || typeof row !== "object") return false;
 if (lossqStrictLooksLikeClaimRow(row)) return false;

 const policyNumber = lossqStrictPolicyNumber(row);
 const policyKey = lossqStrictPolicyKey(policyNumber);
 const line = lossqStrictPolicyLine(row);

 if (!policyKey || policyKey.length < 8) return false;
 if (!/\d/.test(policyKey)) return false;
 if (lossqStrictIsGenericLine(line)) return false;
 if (lossqStrictDateLike(line) || lossqStrictMoneyLike(line)) return false;

 return true;
}

function lossqStrictCleanPolicySchedule(rows: any[]) {
 const sourceRows = Array.isArray(rows) ? rows : [];
 const validRows = sourceRows.filter(lossqStrictPolicyRowValid);

 const keys = validRows.map((row: any) => lossqStrictPolicyKey(lossqStrictPolicyNumber(row)));

 const filteredRows = validRows.filter((row: any) => {
  const key = lossqStrictPolicyKey(lossqStrictPolicyNumber(row));

  return !keys.some(
   (other: string) =>
    other !== key &&
    other.length > key.length &&
    (other.startsWith(key) || key.includes(other) || other.includes(key))
  );
 });

 const byKey: Record<string, any> = {};

 filteredRows.forEach((row: any) => {
  const key = lossqStrictPolicyKey(lossqStrictPolicyNumber(row));
  const line = lossqStrictPolicyLine(row);

  if (!key) return;

  byKey[key] = {
  ...(byKey[key] || {}),
  ...row,
   policy_number: lossqStrictPolicyNumber(row),
   policy_type: line,
   line_of_business: line,
   coverage: line,
  };
 });

 return Object.values(byKey);
}


// LOSSQ_UNIVERSAL_POLICY_SCHEDULE_CLEANUP_V1
function lossqCleanPolicyKey(value: any) {
 return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function lossqPolicyFamilyTokens(policyNumber: any) {
 return String(policyNumber || "")
 .toUpperCase()
 .split(/[^A-Z0-9]+/)
 .filter((token) => /[A-Z]/.test(token) && token.length >= 2);
}

// LOSSQ_OVERVIEW_POLICY_SCHEDULE_CLAIM_LEAK_FILTER_V1
function lossqOverviewPolicyScheduleText(value: any) {
 return String(value ?? "").replace(/\s+/g, " ").trim();
}

function lossqOverviewPolicyScheduleDateLike(value: any) {
 const raw = lossqOverviewPolicyScheduleText(value);
 if (!raw) return false;

 return Boolean(
  /^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(raw) ||
  /^\d{4}[/-]\d{1,2}[/-]\d{1,2}$/.test(raw) ||
  /^(19|20)\d{2}$/.test(raw)
 );
}

function lossqOverviewPolicyNumberLike(value: any) {
 const raw = lossqOverviewPolicyScheduleText(value).toUpperCase();
 if (!raw) return false;

 if (/(19|20)\d{2}/.test(raw) && /[A-Z]/.test(raw) && /\d/.test(raw)) {
  return true;
 }

 return Boolean(
  /\b(GL|WC|BOP|CPP|CP|AUTO|AL|LIQ|LIQUOR|UMB|UMBRELLA|PROP|PROPERTY|CARGO|IM|EPLI|CYBER|D&O|DO|PL|PROF|GARAGE)\b/.test(raw) &&
  /\d/.test(raw)
 );
}

function lossqOverviewClaimNumberLike(value: any) {
 const raw = lossqOverviewPolicyScheduleText(value).toUpperCase();
 if (!raw) return false;

 if (/\b(CLAIM|CLM|LOSS)\b/.test(raw) && /\d/.test(raw)) {
  return true;
 }

 if (/(19|20)\d{2}/.test(raw)) {
  return false;
 }

 return Boolean(
  /[A-Z]{1,8}[-_][A-Z]{1,8}[-_]\d{4,}/.test(raw) ||
  /[A-Z]{1,8}[-_]\d{5,}/.test(raw) ||
  (/[A-Z]/.test(raw) && /\d{5,}/.test(raw))
 );
}

function lossqOverviewPolicyScheduleRowIsClaimLeak(row: any) {
 if (!row || typeof row !== "object") return false;

 const explicitClaimNumber = lossqOverviewPolicyScheduleText(
  row?.claim_number ||
   row?.claimNumber ||
   row?.claim_no ||
   row?.claim ||
   row?.loss_number ||
   row?.claim_id
 );

 if (explicitClaimNumber) {
  return true;
 }

 const policyNumber = lossqOverviewPolicyScheduleText(
  row?.policy_number ||
   row?.policyNumber ||
   row?.policy_no ||
   row?.policy ||
   row?.number
 );

 const lineOrCoverage = lossqOverviewPolicyScheduleText(
  row?.policy_type ||
   row?.coverage ||
   row?.line_of_business ||
   row?.line ||
   row?.lob
 );

 const effectiveValue = lossqOverviewPolicyScheduleText(
  row?.effective_date ||
   row?.policy_effective_date ||
   row?.effective ||
   row?.start_date
 );

 const expirationValue = lossqOverviewPolicyScheduleText(
  row?.expiration_date ||
   row?.policy_expiration_date ||
   row?.expiration ||
   row?.end_date
 );

 const hasClaimPersonInDateColumn =
  Boolean(effectiveValue && /[A-Za-z]/.test(effectiveValue) && !lossqOverviewPolicyScheduleDateLike(effectiveValue));

 const hasStateInExpirationColumn =
  Boolean(/^[A-Z]{2}$/.test(expirationValue.toUpperCase()));

 const policyCellLooksLikeClaim = lossqOverviewClaimNumberLike(policyNumber);
 const coverageCellLooksLikePolicy = lossqOverviewPolicyNumberLike(lineOrCoverage);

 return Boolean(
  policyCellLooksLikeClaim &&
   (
    coverageCellLooksLikePolicy ||
    hasClaimPersonInDateColumn ||
    hasStateInExpirationColumn
   )
 );
}

function lossqOverviewPolicyScheduleRows(rows: any) {
 return lossqStrictCleanPolicySchedule(rows).filter(
  (row: any) => !lossqOverviewPolicyScheduleRowIsClaimLeak(row)
 );
}
function lossqLooksLikeClaimRow(row: any) {
 if (!row || typeof row !== "object") return false;

 const claimNumber = String(
  row?.claim_number ||
   row?.claimNumber ||
   row?.claim_no ||
   row?.claim ||
   row?.loss_number ||
   ""
 ).trim();

 const status = String(row?.status || "").trim().toLowerCase();
 const cause = String(row?.cause_of_loss || row?.loss_description || row?.description || "").trim();

 return Boolean(
  claimNumber ||
   cause ||
   ["open", "closed", "reopen", "reopened", "pending"].includes(status)
 );
}

function lossqPolicyNumberFromRow(row: any) {
 return String(
  row?.policy_number ||
   row?.policyNumber ||
   row?.policy_no ||
   row?.policy ||
   row?.main_policy ||
   ""
 ).trim();
}

function lossqPolicyLineFromRow(row: any) {
 return String(
  row?.policy_type ||
   row?.line_coverage ||
   row?.line_of_business ||
   row?.coverage ||
   row?.line ||
   row?.lob ||
   ""
 ).trim();
}

function lossqIsGenericPolicyLine(value: any) {
 const clean = String(value || "").trim().toLowerCase();
 return !clean || ["policy", "policies", "coverage", "line", "unknown", "n/a", "none", "-"].includes(clean);
}

function lossqCleanPolicyScheduleRows(rows: any[]) {
 const sourceRows = Array.isArray(rows) ? rows : [];
 const validRows = sourceRows.filter((row: any) => {
  if (!row || typeof row !== "object") return false;
  if (lossqLooksLikeClaimRow(row)) return false;

  const policyNumber = lossqPolicyNumberFromRow(row);
  const policyKey = lossqCleanPolicyKey(policyNumber);
  const line = lossqPolicyLineFromRow(row);

  return Boolean(policyKey && line && !lossqIsGenericPolicyLine(line));
 });

 const byKey: Record<string, any> = {};

 validRows.forEach((row: any) => {
  const policyNumber = lossqPolicyNumberFromRow(row);
  const key = lossqCleanPolicyKey(policyNumber);
  if (!key) return;

  const existingKey = Object.keys(byKey).find(
   (otherKey) =>
    otherKey === key ||
    otherKey.includes(key) ||
    key.includes(otherKey)
  );

  const targetKey =
   existingKey && existingKey.length >= key.length ? existingKey : key;

  const existing = existingKey ? byKey[existingKey] : undefined;

  const merged = {
  ...(existing || {}),
  ...row,
   policy_number:
    String(lossqPolicyNumberFromRow(existing || "")).length > String(policyNumber).length
     ? lossqPolicyNumberFromRow(existing)
     : policyNumber,
  };

  if (existingKey && targetKey !== existingKey) {
   delete byKey[existingKey];
  }

  byKey[targetKey] = merged;
 });

 return Object.values(byKey);
}


function getBestEvaluationDate(profileLike: any) {
 const explicitValuationDate = normalizeDateInput(
  profileLike?.valuation_date ||
   profileLike?.loss_run_valuation_date ||
   profileLike?.valuationDate ||
   profileLike?.lossRunValuationDate ||
   profileLike?.evaluation_date
 );

 if (explicitValuationDate) return explicitValuationDate;

 const derivedDate = getEvaluationDateFromExpiration(
  profileLike?.expiration_date ||
   profileLike?.policy_expiration_date ||
   profileLike?.expiry_date
 );

 return derivedDate || "";
}

function normalizePolicyNumber(value: any) {
 return String(value || "").trim().toUpperCase();
}

function getClaimPolicyNumber(claim: any) {
 return normalizePolicyNumber(
  claim?.policy_number ||
   claim?.policyNumber ||
   claim?.policy_no ||
   claim?.policy ||
   claim?.policy_id
 );
}

// LOSSQ_DEDUPE_VISIBLE_CLAIMS_V1
function getClaimDedupeKey(claim: any) {
 const claimNumber = normalizePolicyNumber(
  claim?.claim_number ||
   claim?.claimNumber ||
   claim?.claim_no ||
   claim?.claim_id ||
   claim?.id
 );

 const policyNumber = getClaimPolicyNumber(claim);

 const lossDate = String(
  claim?.date_of_loss ||
   claim?.loss_date ||
   claim?.dateOfLoss ||
   ""
 ).trim();

 const incurred = String(
  claim?.total_incurred ||
   claim?.incurred ||
   claim?.total ||
   ""
 ).trim();

 if (claimNumber && claimNumber !== "UNKNOWN") {
  return `${claimNumber}|${policyNumber || "NO-POLICY"}`;
 }

 return `${policyNumber}|${lossDate}|${incurred}`;
}

function dedupeClaims(claims: any[]) {
 const seen = new Set<string>();
 const next: any[] = [];

 (claims || []).forEach((claim) => {
  const key = getClaimDedupeKey(claim);
  if (!key || seen.has(key)) return;
  seen.add(key);
  next.push(claim);
 });

 return next;
}


function isOpenClaimStatus(claim: any) {
 const status = String(claim?.status || "").trim().toLowerCase();

 if (!status) return false;

 return [
  "open",
  "pending",
  "reopened",
  "active",
  "in progress",
  "watch",
 ].includes(status);
}

function toMoneyNumber(value: any) {
 if (value === null || value === undefined || value === "") return 0;

 const cleaned = String(value).replace(/[$,]/g, "").trim();
 const parsed = Number(cleaned);

 return Number.isFinite(parsed) ? parsed : 0;
}

function getClaimIncurred(claim: any) {
 const direct =
  claim?.total_incurred ??
  claim?.totalIncurred ??
  claim?.incurred ??
  claim?.incurred_amount ??
  claim?.loss_amount ??
  claim?.amount;

 const directValue = toMoneyNumber(direct);

 if (directValue > 0) return directValue;

 return (
  toMoneyNumber(claim?.paid_amount || claim?.paid || claim?.paid_loss) +
  toMoneyNumber(claim?.reserve_amount || claim?.reserve || claim?.outstanding_reserve)
 );
}

function normalizeProfiles(data: any): AnyObject[] {
 if (Array.isArray(data)) return data;
 if (Array.isArray(data?.profiles)) return data.profiles;
 if (Array.isArray(data?.accounts)) return data.accounts;
 if (data && typeof data === "object" && data.policy_number) return [data];
 return [];
}


// LOSSQ_PROFILE_SWITCH_CLEAN_RESET_V1
function looksLikeDateOnly(value: any) {
 const text = String(value || "").trim();
 return /^\d{4}-\d{2}-\d{2}$/.test(text) || /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text);
}

function looksLikeExposureText(value: any) {
 const text = String(value || "").toLowerCase();
 return /payroll|revenue|vehicles?|drivers?|employees?|limit|deductible|tiv|premium|expiration date|effective date|primary state/.test(text);
}

function looksLikeCarrierName(value: any) {
  const text = String(value || "").trim();
  if (/sample data only|not an actual insurance record/i.test(text)) return false;
  if (!text || looksLikeDateOnly(text) || looksLikeExposureText(text)) return false;
  return /insurance|mutual|specialty|casualty|indemnity|underwriters|carrier|risk|group|national|state|commercial|berkley|zurich|travelers|hartford|liberty|carolina/i.test(text);
}

function cleanScheduleDate(value: any, fallback?: any) {
 // LOSSQ_POLICY_SCHEDULE_SMART_FALLBACK_V1
 const text = String(value || "").trim();
 const fallbackText = String(fallback || "").trim();

 if (looksLikeDateOnly(text)) return text;
 if (looksLikeDateOnly(fallbackText)) return fallbackText;

 return "-";
}

function cleanScheduleCarrier(value: any, fallback?: any) {
  const primary = lossqFrontendCarrierDisplayCleanV2(value);
  const secondary = lossqFrontendCarrierDisplayCleanV2(fallback);

 const primaryIsPartial =
  /^(specialty|commercial|mutual|insurance|carrier)$/i.test(primary) ||
  primary.length < 10;

 // Prefer the full account carrier if the row only has a partial word like "Specialty".
 if (looksLikeCarrierName(secondary) && (!looksLikeCarrierName(primary) || primaryIsPartial)) {
  return secondary;
 }

 if (looksLikeCarrierName(primary)) return primary;
 if (looksLikeCarrierName(secondary)) return secondary;

 return "-";
}

function cleanScheduleText(value: any) {
 const text = String(value || "").trim();
 if (!text) return "-";
 if (/expiration date|effective date|primary state/i.test(text)) return "-";
 return text;
}

function getUniversalIndustryLabel(profileLike: any, claimsLike: any[] = []) {
 const rawText = [
  profileLike?.business_name,
  profileLike?.line_of_business,
  profileLike?.industry,
  profileLike?.business_description,
  profileLike?.operations,
  profileLike?.class_code,
  profileLike?.class_codes,
 ...(Array.isArray(profileLike?.policies)
   ? profileLike.policies.map((p: any) => `${p?.line_of_business || ""} ${p?.policy_type || ""} ${p?.coverage || ""}`)
   : []),
 ...claimsLike.map((claim: any) => `${claim?.line_of_business || ""} ${claim?.claim_type || ""} ${claim?.description || ""} ${claim?.cause_of_loss || ""}`),
 ]
 .join(" ")
 .toLowerCase();

 if (/clean|janitor|facility|property maintenance|maintenance|repair|premises|building/.test(rawText)) {
  return "property maintenance, facility services, premises liability, and light repair operations";
 }

 if (/restaurant|food|hospitality/.test(rawText)) {
  return "hospitality and premises operations";
 }

 if (/contractor|construction|trade/.test(rawText)) {
  return "contractor and construction operations";
 }

 if (/truck|transport|fleet|auto|driver|vehicle/.test(rawText)) {
  return "commercial auto and fleet operations";
 }

 return "the account's actual business operations and coverage lines";
}

function resetProfileAnalyticsState(setters: any) {
 setters.setSummary?.({});
 setters.setDecision?.({});
 setters.setCarrierAppetite?.({});
 setters.setSubmissionReadiness?.({});
 setters.setCarrierMatch?.({});
 setters.setPremiumForecast?.({});
 setters.setSubmissionBuilder?.({});
 setters.setTimeline?.({});
 setters.setSelectedClaim?.(null);
 setters.setLazyLoadedTools?.({});
 setters.setLazyToolLoading?.({});
 clearCachedSelectedClaim();
}

function firstNonEmptyArray(...values: any[]) {
 for (const value of values) {
  if (Array.isArray(value) && value.length > 0) return value;
 }

 return [];
}

// LOSSQ_DERIVE_EXPOSURE_FROM_POLICY_ROWS_V3
// LOSSQ_EXPOSURE_EXTRACTOR_LABEL_STRICT_V3
function deriveExposureInputsFromPolicyRows(profileLike: any) {
 const exposure: AnyObject = {};

 const cleanValue = (value: any) =>
  String(value ?? "").replace(/\s+/g, " ").trim();

 const normalizeKey = (value: any) =>
  cleanValue(value).toLowerCase().replace(/[^a-z0-9]/g, "");

 const setIfBlank = (field: string, value: any) => {
  const clean = cleanValue(value);
  if (clean && !cleanValue(exposure[field])) {
   exposure[field] = clean;
  }
 };

 const isDateLike = (value: any) => {
  const raw = cleanValue(value);
  return (
   /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(raw) ||
   /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(raw) ||
   /^(19|20)\d{2}$/.test(raw)
  );
 };

 const cleanMoney = (value: any) => {
  const raw = cleanValue(value);
  if (!raw || isDateLike(raw)) return "";
  const match = raw.match(/\$?\s*[0-9][0-9,]*(?:\.\d{2})?/);
  if (!match) return "";
  const valueText = match[0].replace(/\s+/g, "");
  if (/^(19|20)\d{2}$/.test(valueText.replace(/[$,]/g, ""))) return "";
  return valueText;
 };

 const cleanCount = (value: any) => {
  const raw = cleanValue(value);
  if (!raw || isDateLike(raw)) return "";
  const match = raw.match(/\b[0-9][0-9,]*\b/);
  if (!match) return "";
  const valueText = match[0].replace(/,/g, "");
  if (/^(19|20)\d{2}$/.test(valueText)) return "";
  return valueText;
 };

 const fieldMap: Record<string, string> = {
  currentpremium: "current_premium",
  annualpremium: "current_premium",
  writtenpremium: "current_premium",
  totalpremium: "current_premium",
  premium: "current_premium",

  expiringpremium: "expiring_premium",
  priorpremium: "expiring_premium",
  previouspremium: "expiring_premium",

  targetrenewalpremium: "target_renewal_premium",
  renewalpremium: "target_renewal_premium",
  estimatedrenewalpremium: "target_renewal_premium",

  primarylineofbusiness: "line_of_business",
  lineofbusiness: "line_of_business",
  lob: "line_of_business",
  policytype: "line_of_business",
  coverage: "line_of_business",

  state: "state",
  primarystate: "state",

  classcode: "class_code",
  classcodes: "class_codes",

  policylimits: "limits",
  limits: "limits",
  coveragelimit: "coverage_limit",
  deductible: "deductible",
  retention: "retention",
  sir: "retention",

  payroll: "payroll",
  annualpayroll: "payroll",
  estimatedpayroll: "payroll",

  revenue: "revenue",
  annualrevenue: "revenue",
  sales: "sales",
  grosssales: "sales",
  receipts: "receipts",
  grossreceipts: "receipts",

  employeecount: "employee_count",
  employees: "employee_count",
  numberofemployees: "employee_count",

  vehiclecount: "vehicle_count",
  vehicles: "vehicle_count",
  powerunits: "vehicle_count",

  drivercount: "driver_count",
  drivers: "driver_count",

  propertytiv: "property_tiv",
  totalinsuredvalue: "property_tiv",
  tiv: "tiv",

  buildingvalue: "building_value",
  buildinglimit: "building_value",
  contentsvalue: "contents_value",
  businesspersonalproperty: "contents_value",
  bpp: "contents_value",

  squarefootage: "square_footage",
  sqft: "square_footage",
  locationcount: "location_count",
  locations: "location_count",
  unitcount: "unit_count",
  units: "unit_count",

  cargolimit: "cargo_limit",
  umbrellalimit: "umbrella_limit",
  excesslimit: "umbrella_limit",

  experiencemod: "experience_mod",
  mod: "mod",
  exposurechangepercent: "exposure_change_percent",
  cyberrevenue: "cyber_revenue",
  professionalrevenue: "professional_revenue",
  exposurebasis: "exposure_basis",
 };

 const moneyFields = new Set([
  "current_premium",
  "expiring_premium",
  "target_renewal_premium",
  "limits",
  "coverage_limit",
  "deductible",
  "retention",
  "payroll",
  "revenue",
  "sales",
  "receipts",
  "property_tiv",
  "tiv",
  "building_value",
  "contents_value",
  "cargo_limit",
  "umbrella_limit",
  "cyber_revenue",
  "professional_revenue",
 ]);

 const countFields = new Set([
  "employee_count",
  "vehicle_count",
  "driver_count",
  "square_footage",
  "location_count",
  "unit_count",
 ]);

 const applyMappedValue = (key: any, value: any) => {
  const mapped = fieldMap[normalizeKey(key)];
  if (!mapped) return;

  if (moneyFields.has(mapped)) {
   setIfBlank(mapped, cleanMoney(value));
   return;
  }

  if (countFields.has(mapped)) {
   setIfBlank(mapped, cleanCount(value));
   return;
  }

  setIfBlank(mapped, value);
 };

 const collectRows = (value: any): any[] => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
   try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
   } catch {
    return [];
   }
  }
  return [];
 };

 const localRows = (() => {
  if (typeof window === "undefined") return [];
  try {
   const cached = localStorage.getItem(CURRENT_UPLOAD_CACHE_KEY);
   const parsed = cached ? JSON.parse(cached) : null;
   if (Array.isArray(parsed)) return parsed;
   if (Array.isArray(parsed?.claims)) return parsed.claims;
   if (Array.isArray(parsed?.rows)) return parsed.rows;
   return [];
  } catch {
   return [];
  }
 })();

 const rows = [
  profileLike,
  profileLike?.validation,
  profileLike?.exposure_inputs,
  profileLike?.exposures,
  profileLike?.premium_worksheet,
  profileLike?.summary,
 ...collectRows(profileLike?.policies),
 ...collectRows(profileLike?.policy_schedule),
 ...collectRows(profileLike?.premium_worksheet),
 ...collectRows(profileLike?.exposures),
 ...collectRows(profileLike?.exposure_inputs),
 ...collectRows(profileLike?.validation?.policies),
 ...collectRows(profileLike?.validation?.policy_schedule),
 ...collectRows(profileLike?.validation?.premium_worksheet),
 ...collectRows(profileLike?.validation?.exposures),
 ...localRows,
 ].filter(Boolean);

 rows.forEach((row: any) => {
  if (!row || typeof row !== "object") return;

  Object.entries(row).forEach(([key, value]) => {
   applyMappedValue(key, value);
  });

  // Some upload rows may use display labels in one column and value in another.
  const label =
   row.label ||
   row.field ||
   row.metric ||
   row.name ||
   row.exposure_label ||
   row.exposure_type ||
   "";

  const value =
   row.value ||
   row.amount ||
   row.exposure_value ||
   row.exposure ||
   row.current_value ||
   row.manual_value ||
   "";

  if (label && value) {
   applyMappedValue(label, value);
  }
 });

 const labeledText = rows
 .map((row: any) => {
   if (!row || typeof row !== "object") return "";
   return Object.entries(row)
   .map(([key, value]) => `${key}: ${value}`)
   .join(" | ");
  })
 .join(" | ");

 const moneyAfter = (labels: string[]) => {
  for (const label of labels) {
   const pattern = new RegExp(`${label}[^$0-9]{0,50}(\\$?\\s*[0-9][0-9,]*(?:\\.\\d{2})?)`, "i");
   const match = labeledText.match(pattern);
   if (match) {
    const cleaned = cleanMoney(match[1]);
    if (cleaned) return cleaned;
   }
  }
  return "";
 };

 const countAfter = (labels: string[]) => {
  for (const label of labels) {
   const pattern = new RegExp(`${label}[^0-9]{0,50}([0-9][0-9,]*)`, "i");
   const match = labeledText.match(pattern);
   if (match) {
    const cleaned = cleanCount(match[1]);
    if (cleaned) return cleaned;
   }
  }
  return "";
 };

 setIfBlank("current_premium", moneyAfter(["current premium", "annual premium", "written premium", "total premium"]));
 setIfBlank("expiring_premium", moneyAfter(["expiring premium", "prior premium", "previous premium"]));
 setIfBlank("target_renewal_premium", moneyAfter(["target renewal premium", "renewal premium", "estimated renewal premium"]));
 setIfBlank("payroll", moneyAfter(["annual payroll", "estimated payroll", "payroll"]));
 setIfBlank("revenue", moneyAfter(["annual revenue", "gross sales", "revenue"]));
 setIfBlank("sales", moneyAfter(["gross sales", "sales"]));
 setIfBlank("receipts", moneyAfter(["gross receipts", "receipts"]));
 setIfBlank("property_tiv", moneyAfter(["property tiv", "total insured value"]));
 setIfBlank("tiv", moneyAfter(["total insured value", "tiv"]));
 setIfBlank("coverage_limit", moneyAfter(["coverage limit", "policy limit"]));
 setIfBlank("limits", moneyAfter(["policy limits", "coverage limit"]));
 setIfBlank("deductible", moneyAfter(["deductible"]));
 setIfBlank("umbrella_limit", moneyAfter(["umbrella limit", "excess limit"]));
 setIfBlank("cyber_revenue", moneyAfter(["cyber revenue"]));
 setIfBlank("professional_revenue", moneyAfter(["professional revenue"]));

 setIfBlank("employee_count", countAfter(["employee count", "number of employees", "employees"]));
 setIfBlank("vehicle_count", countAfter(["vehicle count", "vehicles", "power units"]));
 setIfBlank("driver_count", countAfter(["driver count", "drivers"]));
 setIfBlank("location_count", countAfter(["location count", "locations"]));
 setIfBlank("unit_count", countAfter(["unit count", "units"]));
 setIfBlank("square_footage", countAfter(["square footage", "sq ft", "sqft"]));
 // Primary Line of Business is manual-only in Exposure Inputs.
 const basisParts = [
  exposure.payroll ? `Payroll: ${exposure.payroll}` : "",
  exposure.revenue ? `Revenue: ${exposure.revenue}` : "",
  exposure.vehicle_count ? `Vehicles: ${exposure.vehicle_count}` : "",
  exposure.driver_count ? `Drivers: ${exposure.driver_count}` : "",
  exposure.employee_count ? `Employees: ${exposure.employee_count}` : "",
  exposure.property_tiv ? `Property TIV: ${exposure.property_tiv}` : "",
  exposure.coverage_limit ? `Limit: ${exposure.coverage_limit}` : "",
 ].filter(Boolean);

 if (basisParts.length > 0) {
  setIfBlank("exposure_basis", basisParts.join(" | "));
 }

 delete exposure.line_of_business;
 delete exposure.primary_line_of_business;
 delete exposure.class_code;
 delete exposure.class_codes;
 delete exposure.state;

 return exposure;
}

function cleanPolicyScheduleDisplayValue(value: any, kind?: "date" | "carrier") {
 const text = String(value || "").trim();

 if (!text) return "-";

 if (kind === "date") {
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(text)) return text;
  return "-";
 }

 if (kind === "carrier") {
  if (/payroll|revenue|vehicles|drivers|limit|deductible|tiv|employee/i.test(text)) {
   return "-";
  }
 }

 return text;
}

function getCachedProfiles(): AnyObject[] {
 if (typeof window === "undefined") return [];

 try {
  const raw = localStorage.getItem(PROFILE_CACHE_KEY);
  const parsed = raw ? JSON.parse(raw) : [];
  return Array.isArray(parsed) ? parsed : [];
 } catch {
  return [];
 }
}

function setCachedProfiles(profiles: AnyObject[]) {
 if (typeof window === "undefined") return;
 localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profiles));
}


function getCachedSelectedPolicy() {
 if (typeof window === "undefined") return "";
 return normalizePolicyNumber(localStorage.getItem(SELECTED_POLICY_CACHE_KEY));
}

function setCachedSelectedPolicy(policyNumber: any) {
 if (typeof window === "undefined") return;

 const normalized = normalizePolicyNumber(policyNumber);

 if (normalized) {
  localStorage.setItem(SELECTED_POLICY_CACHE_KEY, normalized);
 }
}

function clearCachedSelectedPolicy() {
 if (typeof window === "undefined") return;
 localStorage.removeItem(SELECTED_POLICY_CACHE_KEY);
}

function getCachedSelectedClaim(): AnyObject | null {
 if (typeof window === "undefined") return null;

 try {
  const raw =
   sessionStorage.getItem(SELECTED_CLAIM_CACHE_KEY) ||
   localStorage.getItem(SELECTED_CLAIM_CACHE_KEY);

  const parsed = raw ? JSON.parse(raw) : null;
  return parsed && typeof parsed === "object" ? parsed : null;
 } catch {
  return null;
 }
}

function setCachedSelectedClaim(claim: AnyObject) {
 if (typeof window === "undefined") return;

 if (claim && typeof claim === "object") {
  const value = JSON.stringify(claim);
  sessionStorage.setItem(SELECTED_CLAIM_CACHE_KEY, value);
  localStorage.setItem(SELECTED_CLAIM_CACHE_KEY, value);
 }
}

function clearCachedSelectedClaim() {
 if (typeof window === "undefined") return;

 sessionStorage.removeItem(SELECTED_CLAIM_CACHE_KEY);
 localStorage.removeItem(SELECTED_CLAIM_CACHE_KEY);
}


function getCachedLastUploadReview(): AnyObject {
 if (typeof window === "undefined") return {};

 try {
  const raw = localStorage.getItem("lossq_last_upload_review");
  const parsed = raw ? JSON.parse(raw) : {};
  return parsed && typeof parsed === "object" ? parsed : {};
 } catch {
  return {};
 }
}

function clearCachedLastUploadReview() {
 if (typeof window === "undefined") return;
 localStorage.removeItem("lossq_last_upload_review");
}

function getCachedCurrentUpload(): AnyObject {
 if (typeof window === "undefined") return {};

 try {
  const raw = localStorage.getItem(CURRENT_UPLOAD_CACHE_KEY);
  const parsed = raw ? JSON.parse(raw) : {};
  return parsed && typeof parsed === "object" ? parsed : {};
 } catch {
  return {};
 }
}

function setCachedCurrentUpload(upload: AnyObject) {
 if (typeof window === "undefined") return;
 localStorage.setItem(CURRENT_UPLOAD_CACHE_KEY, JSON.stringify(upload || {}));
}

function clearCachedCurrentUpload() {
 if (typeof window === "undefined") return;
 localStorage.removeItem(CURRENT_UPLOAD_CACHE_KEY);
}

// LOSSQ_STRICT_SELECTED_PROFILE_CLAIMS_V1
function claimMatchesPolicySet(claim: any, policySet: Set<string>) {
 if (!policySet || policySet.size === 0) return false;

 // LOSSQ_ACCOUNT_LEVEL_CLAIM_MATCH_V1
 // Match both child policy claims and account-level claims.
 // Some uploaded loss runs normalize duplicate/worksheet rows to the account key,
 // while other rows retain the child policy number.
 const possibleClaimKeys = [
  getClaimPolicyNumber(claim),
  claim?.account_number,
  claim?.accountNumber,
  claim?.customer_number,
  claim?.customerNumber,
  claim?.profile_policy_number,
  claim?.selected_policy_number,
 ]
 .map((item: any) => normalizePolicyNumber(item))
 .filter(Boolean);

 return possibleClaimKeys.some((key) => policySet.has(key));
}

function mergeClaimsByNumber(existing: any[], incoming: any[]) {
 const map = new Map<string, any>();

 [...existing,...incoming].forEach((claim) => {
  const key = `${claim?.claim_number || claim?.claimNumber || claim?.id || Math.random()}-${getClaimPolicyNumber(claim)}`;
  map.set(key, claim);
 });

 return Array.from(map.values());
}

function getClaimNumberValue(claim: any) {
 return String(claim?.claim_number || claim?.claimNumber || claim?.number || "").trim().toUpperCase();
}

function sameClaimRecord(a: any, b: any) {
 return (
  getClaimNumberValue(a) &&
  getClaimNumberValue(a) === getClaimNumberValue(b) &&
  getClaimPolicyNumber(a) === getClaimPolicyNumber(b)
 );
}


function cleanMoneyInput(value: any) {
 return String(value || "")
 .replace(/[^0-9.\-]/g, "")
 .trim();
}

function findTextValue(rawText: string, labels: string[]) {
 const text = String(rawText || "");
 const lines = text
 .split(/\r?\n/)
 .map((line) => line.trim())
 .filter(Boolean);

 for (const label of labels) {
  const safe = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const inline = new RegExp(`${safe}\\s*[:=\\-]?\\s*([^\\n\\r|]+)`, "i");
  const inlineMatch = text.match(inline);
  if (inlineMatch?.[1]) {
   const value = inlineMatch[1].trim();
   if (value && value.length < 120) return value;
  }

  const lineIndex = lines.findIndex((line) =>
   line.toLowerCase().includes(label.toLowerCase())
  );

  if (lineIndex >= 0 && lines[lineIndex + 1]) {
   const value = lines[lineIndex + 1].trim();
   if (value && value.length < 120) return value;
  }
 }

 return "";
}

function extractExposureInputsFromUploadText(rawText: string) {
 const text = String(rawText || "");

 if (!text.trim()) return {};

 const exposure: AnyObject = {
  current_premium: cleanMoneyInput(
   findTextValue(text, [
    "Current Premium",
    "Expiring Premium",
    "Annual Premium",
    "Premium",
   ])
  ),
  expiring_premium: cleanMoneyInput(
   findTextValue(text, [
    "Expiring Premium",
    "Prior Premium",
    "Current Term Premium",
   ])
  ),
  target_renewal_premium: cleanMoneyInput(
   findTextValue(text, [
    "Target Renewal Premium",
    "Target Premium",
    "Renewal Target",
   ])
  ),
  exposure_basis:
   findTextValue(text, [
    "Exposure Basis",
    "Rating Basis",
    "Premium Basis",
   ]) || "",
  payroll: cleanMoneyInput(
   findTextValue(text, [
    "Payroll",
    "Estimated Payroll",
    "Annual Payroll",
   ])
  ),
  revenue: cleanMoneyInput(
   findTextValue(text, [
    "Revenue",
    "Sales",
    "Gross Sales",
    "Annual Revenue",
    "Receipts",
   ])
  ),
  sales: cleanMoneyInput(
   findTextValue(text, [
    "Sales",
    "Gross Sales",
   ])
  ),
  receipts: cleanMoneyInput(
   findTextValue(text, [
    "Receipts",
    "Gross Receipts",
   ])
  ),
  employee_count:
   findTextValue(text, [
    "Employee Count",
    "Employees",
    "Number of Employees",
   ]) || "",
  vehicle_count:
   findTextValue(text, [
    "Vehicle Count",
    "Power Units",
    "Autos",
    "Scheduled Autos",
   ]) || "",
  driver_count:
   findTextValue(text, [
    "Driver Count",
    "Drivers",
    "Number of Drivers",
   ]) || "",
  property_tiv: cleanMoneyInput(
   findTextValue(text, [
    "Property TIV",
    "TIV",
    "Total Insured Value",
   ])
  ),
  tiv: cleanMoneyInput(
   findTextValue(text, [
    "TIV",
    "Total Insured Value",
   ])
  ),
  building_value: cleanMoneyInput(
   findTextValue(text, [
    "Building Value",
    "Building Limit",
   ])
  ),
  contents_value: cleanMoneyInput(
   findTextValue(text, [
    "Contents Value",
    "Business Personal Property",
    "BPP",
   ])
  ),
  square_footage:
   findTextValue(text, [
    "Square Footage",
    "Sq Ft",
    "Sq. Ft.",
   ]) || "",
  location_count:
   findTextValue(text, [
    "Location Count",
    "Locations",
    "Number of Locations",
   ]) || "",
  unit_count:
   findTextValue(text, [
    "Unit Count",
    "Units",
   ]) || "",
  class_code:
   findTextValue(text, [
    "Class Code",
    "Class Codes",
    "WC Code",
    "GL Class",
   ]) || "",
  class_codes:
   findTextValue(text, [
    "Class Codes",
    "Class Code",
    "WC Code",
    "GL Class",
   ]) || "",
  limits:
   findTextValue(text, [
    "Policy Limits",
    "Limits",
    "Coverage Limit",
   ]) || "",
  coverage_limit:
   findTextValue(text, [
    "Coverage Limit",
    "Policy Limits",
    "Limits",
   ]) || "",
  deductible:
   findTextValue(text, [
    "Deductible",
   ]) || "",
  retention:
   findTextValue(text, [
    "Retention",
    "SIR",
    "Self Insured Retention",
   ]) || "",
  cargo_limit:
   findTextValue(text, [
    "Cargo Limit",
    "Motor Truck Cargo Limit",
   ]) || "",
  umbrella_limit:
   findTextValue(text, [
    "Umbrella Limit",
    "Excess Limit",
    "Umbrella / Excess Limit",
   ]) || "",
  experience_mod:
   findTextValue(text, [
    "Experience Mod",
    "Experience Modification",
    "E-Mod",
    "Mod",
   ]) || "",
  mod:
   findTextValue(text, [
    "Experience Mod",
    "E-Mod",
    "Mod",
   ]) || "",
  exposure_change_percent:
   findTextValue(text, [
    "Exposure Change %",
    "Exposure Change",
    "Projected Change",
   ]) || "",
 };

 Object.keys(exposure).forEach((key) => {
  if (exposure[key] === "" || exposure[key] === null || exposure[key] === undefined) {
   delete exposure[key];
  }
 });

 return exposure;
}

function isBadCarrierValue(value: any) {
 const text = String(value || "").trim().toLowerCase();

 if (!text) return true;

 return [
  "exposure basis",
  "premium worksheet",
  "rating basis",
  "current premium",
  "expiring premium",
  "line coverage",
  "line-of-business",
  "line of business",
  "policy schedule",
  "coverage schedule",
  "carrier",
  "writing carrier",
 ].includes(text);
}

function chooseCleanCarrier(...values: any[]) {
 for (const value of values) {
  const cleaned = String(value || "").trim();
  if (cleaned && !isBadCarrierValue(cleaned)) return cleaned;
 }

 return "";
}

function mergeProfiles(existing: AnyObject[], incoming: AnyObject[]) {
 const map = new Map<string, AnyObject>();

 existing.forEach((item) => {
  const key = item?.policy_number || item?.id;
  if (key) map.set(String(key), item);
 });

 incoming.forEach((item) => {
  const key = item?.policy_number || item?.id;
  if (key) {
   map.set(String(key), {
   ...(map.get(String(key)) || {}),
   ...item,
   });
  }
 });

 return Array.from(map.values());
}


// LOSSQ_FRONTEND_ACCOUNT_NUMBER_POLICY_SANITIZER_V1

// LOSSQ_FRONTEND_ACTUAL_POLICY_ONLY_HELPER_V1
function lossqLooksLikeAccountIdentifier(value: any): boolean {
 const text = String(value || "").trim().toUpperCase();
 if (!text) return false;
 return (
  /\b(ACCT|ACCOUNT|CUST|CUSTOMER|CLIENT)\b/.test(text) ||
  /[-_ ](ACCT|ACCOUNT|CUST|CUSTOMER|CLIENT)[-_ ]/.test(text)
 );
}

function lossqChooseActualPolicyNumber(...values: any[]): string {
 for (const value of values) {
  const text = normalizePolicyNumber(value);
  if (!text) continue;
  if (lossqLooksLikeAccountIdentifier(text)) continue;
  if (lossqLooksLikePolicyNumber(text)) return text;
 }
 return "";
}

function lossqLooksLikePolicyNumber(value: any): boolean {
 const text = String(value || "").trim().toUpperCase();
 if (!text) return false;

 // LOSSQ_FRONTEND_TRUE_ACCOUNT_IDENTIFIER_EXCEPTION_V1
 // Account/customer/client identifiers are not policy numbers.
 if (
  /\b(ACCT|ACCOUNT|CUST|CUSTOMER|CLIENT)\b/.test(text) ||
  /[-_ ](ACCT|ACCOUNT|CUST|CUSTOMER|CLIENT)[-_ ]/.test(text)
 ) {
  return false;
 }

 return /\b[A-Z]{1,8}[- ]?\d{2,6}[- ]?[A-Z0-9]{2,12}\b/.test(text);
}



// LOSSQ_FRONTEND_POLICY_FILTER_KEYS_ONLY_V1
function lossqPolicyFilterKeysOnly(...values: any[]): string[] {
 const seen = new Set<string>();
 const output: string[] = [];

 const pushValue = (value: any) => {
  if (value === null || value === undefined) return;

  if (Array.isArray(value)) {
   value.forEach(pushValue);
   return;
  }

  const raw = String(value || "").trim();
  if (!raw) return;

  // Support comma-separated policy_numbers from API/cache.
  raw.split(",").forEach((part) => {
   const normalized = normalizePolicyNumber(part);
   if (!normalized) return;

   // Account/customer/client identifiers must never be sent as policy_numbers.
   if (lossqLooksLikeAccountIdentifier(normalized)) return;

   // Only send real policy-looking values.
   if (!lossqLooksLikePolicyNumber(normalized)) return;

   if (!seen.has(normalized)) {
    seen.add(normalized);
    output.push(normalized);
   }
  });
 };

 values.forEach(pushValue);
 return output;
}

function lossqCleanAccountNumber(value: any): string {
 // LOSSQ_ACCOUNT_NUMBER_DISPLAY_CLEANER_V3
 // Account/customer/client numbers may contain ACCT, ACCOUNT, CUSTOMER, CLIENT,
 // or CUST. Do not reject them just because they include dashes and numbers.
 const clean = String(value ?? "")
 .replace(/\ufeff/g, "")
 .replace(/\s+/g, " ")
 .trim();

 if (!clean) return "";

 const compact = clean.toUpperCase().replace(/[^A-Z0-9]+/g, "");

 const trueAccountSignal =
  compact.includes("ACCT") ||
  compact.includes("ACCOUNT") ||
  compact.includes("CUSTOMER") ||
  compact.includes("CLIENT") ||
  compact.includes("CUST");

 if (trueAccountSignal) {
  return clean;
 }

 const policyPrefixPattern =
  /^(GL|WC|BOP|AUTO|CA|AL|LIQ|LIQUOR|PROP|CP|UMB|UM|IM|CARGO|GAR|DOL|CY|CYBER|EPL|EPLI|DO|D&O|PL)[-_ ]?\d/i;

 if (policyPrefixPattern.test(clean)) {
  return "";
 }

 return clean;
}


// LOSSQ_FRONTEND_ACCOUNT_NUMBER_DISPLAY_ONLY_REAL_ACCOUNT_V1
function lossqDisplayAccountNumber(profileLike: any): string {
 // LOSSQ_ACCOUNT_NUMBER_DISPLAY_CLEANER_V3
 return lossqCleanAccountNumber(
  profileLike?.account_number ||
   profileLike?.customer_number ||
   profileLike?.accountNumber ||
   profileLike?.customerNumber ||
   profileLike?.client_number ||
   profileLike?.clientNumber ||
   profileLike?.account_id ||
   profileLike?.customer_id ||
   profileLike?.["Account Number"] ||
   profileLike?.["Customer Number"] ||
   profileLike?.["Client Number"]
 );
}


function lossqResolvedAccountNumberForDisplay(...sources: any[]): string {
 // LOSSQ_RESOLVED_ACCOUNT_NUMBER_DISPLAY_V1
 // The upload response can carry the true account number even when the
 // selected display profile has not refreshed yet.
 const expandedSources: any[] = [];

 for (const source of sources) {
  if (!source) continue;

  expandedSources.push(source);

  if (source?.profile) expandedSources.push(source.profile);
  if (source?.account_profile) expandedSources.push(source.account_profile);
  if (source?.accountProfile) expandedSources.push(source.accountProfile);
  if (source?.uploadedProfile) expandedSources.push(source.uploadedProfile);
 }

 for (const source of expandedSources) {
  const accountNumber = lossqDisplayAccountNumber(source);
  if (accountNumber) return accountNumber;
 }

 return "";
}


function clearDeletedProfileBrowserTraces(profileToDelete: any) {
 // LOSSQ_HARD_DELETE_BROWSER_TRACES_V1
 // When a profile/file is deleted, remove every browser-side trace that can rehydrate it.
 if (typeof window === "undefined") return;

 const deleteKeys = [
  normalizePolicyNumber(profileToDelete?.policy_number),
  normalizePolicyNumber(profileToDelete?.account_number),
  normalizePolicyNumber(profileToDelete?.customer_number),
 ...(Array.isArray(profileToDelete?.policies)
   ? profileToDelete.policies.map((p: any) => normalizePolicyNumber(p?.policy_number))
   : []),
 ].filter(Boolean);

 const profileText = JSON.stringify(profileToDelete || "").toLowerCase();

 const shouldRemoveObject = (item: any) => {
  const itemKeys = [
   normalizePolicyNumber(item?.policy_number),
   normalizePolicyNumber(item?.account_number),
   normalizePolicyNumber(item?.customer_number),
  ...(Array.isArray(item?.policies)
    ? item.policies.map((p: any) => normalizePolicyNumber(p?.policy_number))
    : []),
  ].filter(Boolean);

  const itemText = JSON.stringify(item || "").toLowerCase();

  const keyMatch = itemKeys.some((key: string) => deleteKeys.includes(key));

  return keyMatch;
 };

 try {
  const cachedProfiles = JSON.parse(localStorage.getItem(PROFILE_CACHE_KEY) || "[]");
  if (Array.isArray(cachedProfiles)) {
   const nextProfiles = cachedProfiles.filter((item: any) => !shouldRemoveObject(item));
   localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(nextProfiles));
  }
 } catch {
  localStorage.removeItem(PROFILE_CACHE_KEY);
 }

 try {
  const selectedPolicy = normalizePolicyNumber(localStorage.getItem(SELECTED_POLICY_CACHE_KEY));
  if (selectedPolicy && deleteKeys.includes(selectedPolicy)) {
   localStorage.removeItem(SELECTED_POLICY_CACHE_KEY);
  }
 } catch {
  localStorage.removeItem(SELECTED_POLICY_CACHE_KEY);
 }

 // Upload snapshots are intentionally cleared fully.
 // They are temporary parsing state and should never survive a delete.
 localStorage.removeItem(CURRENT_UPLOAD_CACHE_KEY);
 localStorage.removeItem(SELECTED_CLAIM_CACHE_KEY);
 localStorage.removeItem("lossq_last_upload_review");

 // Do not clear all sessionStorage here.
 // It contains lossq_tab_token, and clearing it logs the user out before DELETE finishes.
 sessionStorage.removeItem("lossq_welcome");
 sessionStorage.removeItem("lossq_welcome_name");
}


// LOSSQ_CLEAR_DASHBOARD_TENANT_CACHE_V1
function clearLossQDashboardTenantCache() {
 if (typeof window === "undefined") return;

 const shouldClear = (key: string) => {
  const clean = String(key || "").toLowerCase();

  // LOSSQ_KEEP_SAVED_PROFILE_CACHE_KEYS_V1
  // Never delete saved profile/account/upload keys from this generic cache helper.
  // These keys power saved files, selected profile, and active account persistence.
  if (
   clean.includes("profile") ||
   clean.includes("account") ||
   clean.includes("upload") ||
   clean.includes("selected_policy") ||
   clean.includes("onboarding")
  ) {
   return false;
  }

  return (
   clean.includes("claim") ||
   clean.includes("claims") ||
   clean.includes("profile") ||
   clean.includes("account") ||
   clean.includes("dashboard") ||
   clean.includes("carrier") ||
   clean.includes("renewal")
  );
 };

 Object.keys(localStorage).forEach((key) => {
  if (shouldClear(key) && key !== "lossq_token") {
   localStorage.removeItem(key);
  }
 });

 Object.keys(sessionStorage).forEach((key) => {
  if (shouldClear(key)) {
   sessionStorage.removeItem(key);
  }
 });
}


// LOSSQ_EXTRACTION_REVIEW_BANNER_V1




// LOSSQ_SUBMISSION_BUILDER_CARRIER_FACING_CLAIM_EXPLANATIONS_V1
function lossqSubmissionClean(value: any) {
 return String(value ?? "").replace(/\s+/g, " ").trim();
}

function lossqSubmissionMoneyNumber(value: any) {
 const raw = lossqSubmissionClean(value).replace(/[$,]/g, "").replace("(", "-").replace(")", "");
 const number = Number(raw);
 return Number.isFinite(number) ? number : 0;
}

function lossqSubmissionFormatMoney(value: any) {
 const number = lossqSubmissionMoneyNumber(value);
 return `$${Math.round(number).toLocaleString()}`;
}

function lossqSubmissionPaid(claim: any) {
 return lossqSubmissionMoneyNumber(claim?.paid_amount || claim?.paid || claim?.paid_total || claim?.amount_paid);
}

function lossqSubmissionReserve(claim: any) {
 return lossqSubmissionMoneyNumber(claim?.reserve_amount || claim?.reserve || claim?.outstanding_reserve || claim?.case_reserve);
}

function lossqSubmissionIncurred(claim: any) {
 const direct = lossqSubmissionMoneyNumber(
  claim?.total_incurred ||
   claim?.incurred ||
   claim?.total ||
   claim?.total_amount ||
   claim?.gross_incurred
 );

 if (direct > 0) return direct;

 return lossqSubmissionPaid(claim) + lossqSubmissionReserve(claim);
}

function lossqSubmissionClaimNumber(claim: any) {
 return lossqSubmissionClean(
  claim?.claim_number ||
   claim?.claimNumber ||
   claim?.claim_no ||
   claim?.claim_id ||
   claim?.id ||
   "Unnumbered claim"
 );
}

function lossqSubmissionLine(claim: any) {
 return lossqSubmissionClean(
  claim?.line_of_business ||
   claim?.claim_type ||
   claim?.policy_type ||
   claim?.coverage ||
   claim?.line ||
   "Unknown line"
 );
}

function lossqSubmissionStatus(claim: any) {
 return lossqSubmissionClean(claim?.status || claim?.claim_status || claim?.claimStatus || "Status not stated");
}

function lossqSubmissionLossDate(claim: any) {
 return lossqSubmissionClean(
  claim?.loss_date ||
   claim?.date_of_loss ||
   claim?.claim_date ||
   claim?.accident_date ||
   ""
 );
}

function lossqSubmissionDescription(claim: any) {
 return lossqSubmissionClean(
  claim?.description ||
   claim?.claim_description ||
   claim?.loss_description ||
   claim?.cause_of_loss ||
   claim?.notes ||
   ""
 );
}

function lossqSubmissionClaimRows(claimsLike: any[]) {
 const safeClaims = Array.isArray(claimsLike) ? claimsLike : [];

 return safeClaims
  .filter((claim: any) => {
   const claimNumber = lossqSubmissionClaimNumber(claim);
   const line = lossqSubmissionLine(claim);
   const incurred = lossqSubmissionIncurred(claim);

   return claimNumber !== "Unnumbered claim" || line !== "Unknown line" || incurred > 0;
  })
  .sort((a: any, b: any) => lossqSubmissionIncurred(b) - lossqSubmissionIncurred(a));
}

function lossqSubmissionLineSpecificExplanation(claim: any) {
 const line = lossqSubmissionLine(claim).toLowerCase();
 const description = lossqSubmissionDescription(claim);
 const status = lossqSubmissionStatus(claim).toLowerCase();
 const reserve = lossqSubmissionReserve(claim);

 const isOpen = status.includes("open") || status.includes("pending") || status.includes("active");

 if (line.includes("workers") || line.includes("comp") || line === "wc") {
  return isOpen || reserve > 0
   ? "Explain the current medical status, reserve rationale, return-to-work plan, employee safety controls, and whether the reserve has changed since the valuation date."
   : "Explain what happened, whether the employee returned to work, what safety controls were updated, and why the loss is considered resolved.";
 }

 if (line.includes("auto") || line.includes("vehicle") || line.includes("fleet")) {
  return "Explain the accident facts, driver status, preventability, vehicle repair outcome, driver training, MVR review, and any updated fleet safety controls.";
 }

 if (line.includes("cargo") || line.includes("freight")) {
  return "Explain the cargo damage facts, loading or delivery process, chain-of-custody steps, recovery potential, and any updated handling or securement procedures.";
 }

 if (line.includes("liquor")) {
  return "Explain the incident facts, liquor service controls, ID verification, staff training, manager escalation, security response, and any incident log documentation.";
 }

 if (line.includes("general") || line.includes("liability") || line.includes("premises")) {
  return "Explain the premises or liability facts, incident location, inspection procedures, witness documentation, corrective action, and whether similar incidents have occurred.";
 }

 if (line.includes("property") || line.includes("bop")) {
  return "Explain the cause of loss, repair status, mitigation steps, property protection improvements, maintenance controls, and whether the damaged property has been fully restored.";
 }

 if (line.includes("professional") || line.includes("e&o")) {
  return "Explain the client issue, contract or scope of work, documentation controls, quality review steps, and what changed to prevent recurrence.";
 }

 if (line.includes("cyber")) {
  return "Explain the incident timeline, affected systems, containment, notification status, MFA, backups, endpoint protection, and incident response improvements.";
 }

 if (description) {
  return "Explain what happened, why it happened, current claim status, reserve position, corrective action, and why the carrier should view the loss as controlled.";
 }

 return "Confirm the facts of loss, current status, reserve position, corrective action, and whether the insured has documentation to support the explanation.";
}

function lossqSubmissionBrokerPosition(claim: any) {
 const status = lossqSubmissionStatus(claim).toLowerCase();
 const incurred = lossqSubmissionIncurred(claim);
 const reserve = lossqSubmissionReserve(claim);
 const line = lossqSubmissionLine(claim);

 if (status.includes("open") || reserve > 0) {
  return `Position this as an active ${line} claim that needs current adjuster status, reserve support, and a clear closure path before broad carrier release.`;
 }

 if (incurred >= 50000) {
  return `Position this as a severity claim and lead with what changed after the loss, not just the dollar amount.`;
 }

 return `Position this as a resolved ${line} claim with documented corrective action and no indication of ongoing development, if supported by the file.`;
}

function lossqSubmissionClaimExplanations(claimsLike: any[], backendExplanations: any[] = []) {
 const claimRows = lossqSubmissionClaimRows(claimsLike);

 if (claimRows.length > 0) {
  return claimRows.slice(0, 10).map((claim: any) => {
   const claimNumber = lossqSubmissionClaimNumber(claim);
   const line = lossqSubmissionLine(claim);
   const status = lossqSubmissionStatus(claim);
   const paid = lossqSubmissionPaid(claim);
   const reserve = lossqSubmissionReserve(claim);
   const incurred = lossqSubmissionIncurred(claim);
   const lossDate = lossqSubmissionLossDate(claim);
   const description = lossqSubmissionDescription(claim);

   const financials = [
    `total incurred ${lossqSubmissionFormatMoney(incurred)}`,
    paid > 0 ? `paid ${lossqSubmissionFormatMoney(paid)}` : "",
    reserve > 0 ? `reserved ${lossqSubmissionFormatMoney(reserve)}` : "",
   ].filter(Boolean).join(", ");

   // LOSSQ_SUBMISSION_CLAIM_EXPLANATION_ASCII_FORMAT_V1
   return [
    `Claim: ${claimNumber}.`,
    `Line: ${line}.`,
    `Status: ${status}.`,
    lossDate ? `Loss Date: ${lossDate}.` : "",
    `File Facts: ${financials}.`,
    description ? `Loss Detail: ${description}.` : "Loss Detail: Confirm the factual description with the insured or adjuster notes.",
    `Carrier Explanation Needed: ${lossqSubmissionLineSpecificExplanation(claim)}`,
    `Broker Position: ${lossqSubmissionBrokerPosition(claim)}`,
   ].filter(Boolean).join(" ");
  });
 }

 if (Array.isArray(backendExplanations) && backendExplanations.length > 0) {
  return backendExplanations.map((item: any) =>
   [
    item?.claim_number ? `${item.claim_number}:` : "",
    item?.explanation || "",
    item?.broker_position ? `Broker position: ${item.broker_position}` : "",
   ].filter(Boolean).join(" ")
  );
 }

 return ["No claim rows are available yet. Generate the submission package after selecting an account with claims."];
}

function lossqSubmissionCarrierTalkingPoints(
 profileLike: any,
 claimsLike: any[],
 policiesLike: any[],
 forecastLike: any,
 readinessLike: any
) {
 const claimRows = lossqSubmissionClaimRows(claimsLike);
 const businessName = lossqSubmissionClean(
  profileLike?.business_name ||
   profileLike?.named_insured ||
   profileLike?.insured_name ||
   "the insured"
 );

 const totalClaims = claimRows.length;
 const openClaims = claimRows.filter((claim: any) => isOpenClaimStatus(claim)).length;
 const totalIncurred = claimRows.reduce((sum: number, claim: any) => sum + lossqSubmissionIncurred(claim), 0);
 const totalReserve = claimRows.reduce((sum: number, claim: any) => sum + lossqSubmissionReserve(claim), 0);
 const largestClaim = claimRows[0];

 const lineCounts = new Map<string, number>();
 claimRows.forEach((claim: any) => {
  const line = lossqSubmissionLine(claim);
  lineCounts.set(line, (lineCounts.get(line) || 0) + 1);
 });

 const lineSummary = Array.from(lineCounts.entries())
  .slice(0, 5)
  .map(([line, count]) => `${count} ${line}`)
  .join(", ");

 const premiumText = lossqPremiumForecastAlignmentText?.(forecastLike) || "";

 const readinessText =
  readinessLike?.submission_readiness_score != null
   ? `Submission readiness is ${readinessLike.submission_readiness_score}/100, so the package should focus on the missing support items before release.`
   : "Submission readiness should be confirmed before release.";

 const largestText = largestClaim
  ? `Lead with the largest claim: ${lossqSubmissionClaimNumber(largestClaim)} is ${lossqSubmissionLine(largestClaim)} with ${lossqSubmissionFormatMoney(lossqSubmissionIncurred(largestClaim))} incurred${lossqSubmissionReserve(largestClaim) > 0 ? ` and ${lossqSubmissionFormatMoney(lossqSubmissionReserve(largestClaim))} reserved` : ""}.`
  : "No individual claim rows are available yet.";

 return [
  `Present ${businessName} as a submission package, not just a loss run. Start with the account facts, then explain the claim story in plain underwriting language.`,
  totalClaims > 0
   ? `Use these talking points: ${totalClaims} claim${totalClaims === 1 ? "" : "s"} reviewed${lineSummary ? ` across ${lineSummary}` : ""}, ${openClaims} open, ${lossqSubmissionFormatMoney(totalIncurred)} total incurred, and ${lossqSubmissionFormatMoney(totalReserve)} outstanding reserve.`
   : "Use these talking points: claim detail is limited, so the submission needs verified loss history before carrier release.",
  largestText,
  openClaims > 0
   ? "For open claims, do not avoid the issue. Confirm current reserve status, adjuster notes, expected closure timeline, and whether anything has changed since the valuation date."
   : "For closed claims, position the account around resolution, corrective action, and lack of ongoing development.",
  premiumText || "Keep pricing comments tied to Premium Forecast rather than restating a separate pricing opinion.",
  readinessText,
 ].join(" ");
}

function lossqSubmissionCarrierOpeningPosition(profileLike: any, claimsLike: any[]) {
 const claimRows = lossqSubmissionClaimRows(claimsLike);
 const businessName = lossqSubmissionClean(
  profileLike?.business_name ||
   profileLike?.named_insured ||
   profileLike?.insured_name ||
   "The insured"
 );

 if (claimRows.length === 0) {
  return `${businessName} should be submitted with verified operations, policy schedule, exposure inputs, and updated loss history before carrier release.`;
 }

 const openClaims = claimRows.filter((claim: any) => isOpenClaimStatus(claim)).length;
 const totalIncurred = claimRows.reduce((sum: number, claim: any) => sum + lossqSubmissionIncurred(claim), 0);
 const largestClaim = claimRows[0];

 return `${businessName} should be presented with a direct claim explanation rather than a raw loss run. The file shows ${claimRows.length} claim${claimRows.length === 1 ? "" : "s"}, ${openClaims} open, and ${lossqSubmissionFormatMoney(totalIncurred)} total incurred. The carrier conversation should specifically address ${lossqSubmissionClaimNumber(largestClaim)} because it is the largest listed claim at ${lossqSubmissionFormatMoney(lossqSubmissionIncurred(largestClaim))}.`;
}

// LOSSQ_RENEWAL_RISK_PREMIUM_ALIGNMENT_RESTORE_V2
function lossqMoneyDisplayFromAny(value: any) {
 const raw = String(value ?? "").replace(/[$,]/g, "").trim();
 const number = Number(raw);

 if (!Number.isFinite(number) || number <= 0) return "";

 return `$${Math.round(number).toLocaleString()}`;
}

function lossqPercentDisplayFromAny(value: any) {
 if (value === null || value === undefined || value === "") return "";

 const raw = String(value).trim();

 if (!raw) return "";
 if (raw.includes("%")) return raw;

 const number = Number(raw);

 if (!Number.isFinite(number)) return "";

 return `${Math.round(number)}%`;
}

function lossqCleanRenewalSummaryPricingConflict(summaryText: any) {
 return String(summaryText || "")
  .replace(/\s*Expected pricing pressure is[^.]*\./gi, "")
  .replace(/\s*Expected pricing pressure[^.]*\./gi, "")
  .replace(/\s*Pricing pressure is[^.]*\./gi, "")
  .replace(/\s*Expected pricing is[^.]*\./gi, "")
  .replace(/\s*\+\d+%\s*to\s*\+\d+%[^.]*\./gi, "")
  .replace(/\s+/g, " ")
  .trim();
}

function lossqPremiumForecastAlignmentText(forecastLike: any) {
 const currentPremium = lossqMoneyDisplayFromAny(
  forecastLike?.current_premium ||
   forecastLike?.currentPremium ||
   forecastLike?.current
 );

 const expectedRenewal = lossqMoneyDisplayFromAny(
  forecastLike?.expected_renewal_premium ||
   forecastLike?.expectedRenewalPremium ||
   forecastLike?.target_renewal_premium ||
   forecastLike?.targetRenewalPremium
 );

 const expectedIncrease = lossqPercentDisplayFromAny(
  forecastLike?.expected_increase_percent ||
   forecastLike?.expectedIncreasePercent ||
   forecastLike?.increase_percent ||
   forecastLike?.increasePercent
 );

 const likelyRange = String(
  forecastLike?.likely_range_percent ||
   forecastLike?.likelyRangePercent ||
   forecastLike?.likely_range ||
   forecastLike?.likelyRange ||
   ""
 ).trim();

 const pieces: string[] = [];

 if (currentPremium) pieces.push(`current premium is ${currentPremium}`);
 if (expectedRenewal) pieces.push(`expected renewal premium is ${expectedRenewal}`);
 if (expectedIncrease) pieces.push(`expected change is ${expectedIncrease}`);
 if (likelyRange && likelyRange !== "-") pieces.push(`likely range is ${likelyRange}`);

 if (pieces.length === 0) return "";

 return `Premium Forecast is the pricing source of truth for this account: ${pieces.join(", ")}.`;
}

function lossqRenewalOverviewAlignedWithPremium(summaryLike: any, forecastLike: any) {
 const baseSummary = lossqCleanRenewalSummaryPricingConflict(
  summaryLike?.renewal_summary ||
   summaryLike?.summary ||
   summaryLike?.carrier_narrative ||
   ""
 );

 const premiumAlignment = lossqPremiumForecastAlignmentText(forecastLike);

 if (baseSummary && premiumAlignment) {
  return `${baseSummary} ${premiumAlignment}`;
 }

 if (baseSummary) return baseSummary;
 if (premiumAlignment) return premiumAlignment;

 return "Upload claims and generate renewal risk to create an executive renewal overview.";
}


// LOSSQ_RENEWAL_RISK_INSURED_QUESTIONS_V3
function lossqQuestionsToAskInsured(profileLike: any, claimsLike: any[] = [], policiesLike: any[] = []) {
 const safeClaims = Array.isArray(claimsLike) ? claimsLike : [];
 const safePolicies = Array.isArray(policiesLike) ? policiesLike : [];

 const normalizeText = (value: any) =>
  String(value || "")
   .toLowerCase()
   .replace(/[_\-]+/g, " ")
   .replace(/\s+/g, " ")
   .trim();

 const profileText = normalizeText([
  profileLike?.business_name,
  profileLike?.named_insured,
  profileLike?.insured_name,
  profileLike?.industry,
  profileLike?.business_description,
  profileLike?.operations,
  profileLike?.scope_of_work,
  profileLike?.business_operations,
  profileLike?.class_code,
  profileLike?.class_codes,
  profileLike?.naics,
  profileLike?.sic,
 ].join(" "));

 const policyText = normalizeText(
  safePolicies
   .map((policy: any) =>
    [
     policy?.line_of_business,
     policy?.policy_type,
     policy?.coverage,
     policy?.line,
     policy?.policy_number,
    ].join(" ")
   )
   .join(" ")
 );

 const claimText = normalizeText(
  safeClaims
   .map((claim: any) =>
    [
     claim?.line_of_business,
     claim?.claim_type,
     claim?.policy_type,
     claim?.coverage,
     claim?.description,
     claim?.claim_description,
     claim?.loss_description,
     claim?.cause_of_loss,
    ].join(" ")
   )
   .join(" ")
 );

 const exposureText = normalizeText([
  profileLike?.vehicle_count,
  profileLike?.driver_count,
  profileLike?.employee_count,
  profileLike?.location_count,
  profileLike?.payroll,
  profileLike?.revenue,
  profileLike?.exposure_basis,
 ].join(" "));

 const businessScopeText = `${profileText} ${policyText} ${claimText}`;
 const primaryText = `${profileText} ${policyText}`;

 const hasAny = (source: string, patterns: string[]) =>
  patterns.some((pattern) => source.includes(pattern));

 const questions: string[] = [];

 const addQuestion = (question: string) => {
  const cleaned = String(question || "").trim();
  if (!cleaned) return;
  if (questions.includes(cleaned)) return;
  questions.push(cleaned);
 };

 const categoryScore = (patterns: string[]) => {
  let score = 0;

  patterns.forEach((pattern) => {
   if (profileText.includes(pattern)) score += 4;
   if (policyText.includes(pattern)) score += 2;
   if (claimText.includes(pattern)) score += 1;
  });

  return score;
 };

 const scores = {
  healthcare: categoryScore([
   "hospital",
   "healthcare",
   "health care",
   "clinic",
   "medical",
   "patient",
   "resident",
   "nursing",
   "assisted living",
   "caregiver",
   "cna",
   "physician",
   "surgery",
   "rehab",
   "therapy",
   "medication",
  ]),
  barRestaurant: categoryScore([
   "bar",
   "tavern",
   "pub",
   "nightclub",
   "restaurant",
   "grill",
   "cafe",
   "liquor",
   "alcohol",
   "beer",
   "wine",
   "food service",
   "kitchen",
  ]),
  construction: categoryScore([
   "construction",
   "contractor",
   "subcontractor",
   "roofing",
   "framing",
   "electrical",
   "plumbing",
   "hvac",
   "excavation",
   "jobsite",
   "job site",
   "scaffold",
  ]),
  transportation: categoryScore([
   "trucking",
   "courier",
   "delivery",
   "transportation",
   "motor carrier",
   "fleet",
   "commercial auto",
   "business auto",
   "truck",
   "cargo",
   "freight",
   "logistics",
  ]),
  salon: categoryScore([
   "salon",
   "spa",
   "beauty",
   "barber",
   "cosmetology",
   "hair",
   "nail",
   "esthetician",
  ]),
  property: categoryScore([
   "property",
   "building",
   "bop",
   "apartment",
   "lessor",
   "real estate",
   "premises",
   "habitational",
  ]),
  professional: categoryScore([
   "professional",
   "errors and omissions",
   "e&o",
   "consulting",
   "design",
   "advisor",
   "consultant",
  ]),
  cyber: categoryScore([
   "cyber",
   "data",
   "privacy",
   "network",
   "software",
   "technology",
   "ransomware",
  ]),
 };

 const orderedCategories = Object.entries(scores).sort((a: any, b: any) => b[1] - a[1]);
 const primaryCategory = orderedCategories[0]?.[1] > 0 ? orderedCategories[0][0] : "general";

 const openClaims = safeClaims.filter((claim: any) => isOpenClaimStatus(claim));

 const hasWorkersComp =
  hasAny(policyText, ["workers compensation", "workers comp", " wc "]) ||
  hasAny(claimText, ["workers compensation", "workers comp", "employee injury", "injury"]);

 const hasProperty =
  primaryCategory === "property" ||
  hasAny(policyText, ["property", "bop", "building"]) ||
  hasAny(claimText, ["fire", "water damage", "theft", "property"]);

 const hasPremises =
  hasAny(businessScopeText, ["general liability", "premises", "slip", "fall", "trip", "visitor", "customer"]);

 const hasAutoLine =
  hasAny(policyText, ["commercial auto", "business auto", "auto liability", "fleet"]) ||
  hasAny(claimText, ["commercial auto", "auto liability", "vehicle accident"]);

 const hasMaterialAutoOperations =
  primaryCategory === "transportation" ||
  hasAny(profileText, ["courier", "delivery", "trucking", "transportation", "motor carrier", "fleet", "ambulance", "patient transport"]);

 const hasCargoOperations =
  primaryCategory === "transportation" ||
  hasAny(policyText, ["motor truck cargo", "cargo"]) ||
  hasAny(profileText, ["cargo", "freight", "warehouse", "logistics", "delivery"]);

 addQuestion("Has the insured made any operational changes since the reported losses?");

 if (openClaims.length > 0) {
  addQuestion("Has the open claim reserve changed since the valuation date?");
  addQuestion("What is the current status and expected closure timeline for each open claim?");
 }

 if (safeClaims.length > 0) {
  addQuestion("What corrective actions can be documented for the largest and most recent claims?");
 }

 if (primaryCategory === "healthcare") {
  addQuestion("Were patient safety, resident safety, supervision, staffing, or incident-response procedures updated after the reported losses?");
  addQuestion("Are patient fall-prevention procedures, transfer protocols, rounding logs, and incident reports documented?");
  addQuestion("Have medication handling, charting, infection-control, or care-plan review procedures changed since the loss period?");
  addQuestion("Are employee credentials, training records, background checks, and abuse/neglect prevention controls current?");
  addQuestion("Are staffing levels, employee duties, patient volume, or service lines changing for the upcoming renewal term?");
 }

 if (primaryCategory === "barRestaurant") {
  addQuestion("Does the insured maintain liquor service training, ID verification, incident logs, and manager escalation procedures?");
  addQuestion("Were any staff training, security, crowd-control, or patron incident procedures updated after the reported losses?");
  addQuestion("Does the insured use bouncers, live entertainment, late-night hours, bottle service, or special events?");
  addQuestion("Are slip/fall controls documented for entrances, restrooms, dance floors, kitchens, and parking areas?");
  addQuestion("Does the insured have written procedures for food safety, cleaning schedules, and incident reporting?");
 }

 if (primaryCategory === "construction") {
  addQuestion("Does the insured use subcontractors? If yes, are certificates of insurance collected before work begins?");
  addQuestion("Does the insured perform work at heights, hot work, excavation, roofing, electrical work, or other higher-hazard operations?");
  addQuestion("Are jobsite safety meetings, fall protection, tool/equipment controls, and subcontractor controls documented?");
  addQuestion("Are written contracts, hold-harmless agreements, and additional-insured requirements used consistently?");
 }

 if (primaryCategory === "transportation") {
  addQuestion("Have driver screening, MVR review, vehicle maintenance, or accident-prevention procedures changed since the reported auto losses?");
  addQuestion("Does the insured perform overnight driving, high-traffic deliveries, long-distance routes, or time-sensitive operations?");
  addQuestion("Are vehicle use rules, distracted-driving policies, and accident reporting procedures documented?");
  addQuestion("Have cargo handling, loading, securement, warehouse, or delivery procedures changed since the reported cargo losses?");
 }

 if (primaryCategory === "salon") {
  addQuestion("Are licenses, sanitation procedures, chemical handling, client waivers, and incident logs maintained?");
  addQuestion("Were any product-use, slip/fall, burn prevention, or client consultation procedures updated after the reported losses?");
  addQuestion("Are independent booth renters or subcontracted providers used, and are agreements or certificates maintained?");
 }

 if (primaryCategory === "property") {
  addQuestion("Have property protection, maintenance, security, fire prevention, or water-damage controls changed since the reported losses?");
  addQuestion("Are alarms, sprinklers, inspections, repairs, and emergency response procedures documented?");
  addQuestion("Are sidewalks, parking areas, entrances, lighting, and common areas inspected regularly?");
 }

 if (primaryCategory === "professional") {
  addQuestion("Are contracts, scopes of work, client sign-offs, quality review, and documentation procedures current?");
  addQuestion("Have complaint handling, file documentation, peer review, or client communication procedures changed since the reported incident?");
 }

 if (primaryCategory === "cyber") {
  addQuestion("Does the insured maintain MFA, employee phishing training, backups, endpoint protection, and incident response procedures?");
  addQuestion("Have data access controls, vendor controls, privacy procedures, or backup testing changed since the reported event?");
 }

 if (hasWorkersComp && primaryCategory !== "healthcare") {
  addQuestion("Were return-to-work procedures, employee safety training, or job-specific controls updated after the employee injury?");
  addQuestion("Are payroll, employee count, job duties, and class-code exposures changing for the renewal term?");
 }

 if (hasWorkersComp && primaryCategory === "healthcare") {
  addQuestion("Were return-to-work procedures and employee injury-prevention steps updated for clinical and non-clinical staff?");
 }

 if (hasPremises && !["barRestaurant", "healthcare", "property"].includes(primaryCategory)) {
  addQuestion("Does the insured have written premises inspection, incident reporting, and customer or visitor safety procedures?");
 }

 if (hasProperty && !["property", "barRestaurant", "healthcare"].includes(primaryCategory)) {
  addQuestion("Have property protection, maintenance, security, fire prevention, or water-damage controls changed since the reported losses?");
 }

 // Only ask MVR/driver questions when auto is truly part of the account's operations.
 // This prevents a hospital, bar, salon, or property account from receiving transportation questions
 // just because stale claim text or incidental wording contains vehicle-related terms.
 if (hasAutoLine && hasMaterialAutoOperations && primaryCategory !== "healthcare") {
  addQuestion("Have driver screening, MVR review, vehicle maintenance, or accident-prevention procedures changed since the reported auto losses?");
 }

 if (hasAutoLine && hasMaterialAutoOperations && primaryCategory === "healthcare") {
  addQuestion("If the insured operates ambulances, shuttles, or patient transport vehicles, are driver qualification, maintenance, and incident-reporting procedures documented?");
 }

 if (hasCargoOperations && primaryCategory === "transportation") {
  addQuestion("Are delivery condition checks, chain-of-custody steps, and damage reporting procedures documented?");
 }

 if (primaryCategory === "general") {
  addQuestion("What are the insured's primary operations, locations, employee duties, and services performed?");
  addQuestion("Are there any higher-hazard operations, subcontracted work, off-premises work, or special events?");
 }

 addQuestion("Are there any changes in payroll, revenue, employee count, locations, services, or operations for the upcoming renewal term?");
 addQuestion("What documentation can the insured provide to support improved risk controls before carrier submission?");

 return questions.slice(0, 10);
}

// LOSSQ_RENEWAL_RISK_NOTES_SECTION_V1
function lossqRenewalRiskNotesCacheKey(profileLike: any) {
 const key = normalizePolicyNumber(
  profileLike?.account_number ||
   profileLike?.customer_number ||
   profileLike?.policy_number ||
   profileLike?.main_policy ||
   profileLike?.business_name ||
   profileLike?.named_insured ||
   "account"
 );

 return `lossq_renewal_risk_notes_${key || "account"}`;
}

function lossqExtractionQualityFromProfile(profile: any) {
 const quality =
  profile?.extraction_quality ||
  profile?.validation?.extraction_quality ||
  profile?.validation?.quality ||
  null;

 const score =
  quality?.score ??
  profile?.extraction_score ??
  profile?.validation?.extraction_score ??
  null;

 const status =
  quality?.status ||
  profile?.extraction_status ||
  profile?.validation?.extraction_status ||
  "";

 const warnings =
  quality?.warnings ||
  profile?.validation?.extraction_warnings ||
  [];

 const criticalIssues =
  quality?.critical_issues ||
  profile?.validation?.extraction_critical_issues ||
  [];

 const requiresReview =
  Boolean(
   quality?.requires_review ||
   profile?.requires_review ||
   profile?.validation?.requires_review ||
   status === "review_required"
  );

 return {
  quality,
  score,
  status,
  warnings: Array.isArray(warnings) ? warnings : [],
  criticalIssues: Array.isArray(criticalIssues) ? criticalIssues : [],
  requiresReview,
 };
}



function LossQExtractionReviewBanner({ profile }: { profile: any }) {
 const { score, status, warnings, criticalIssues, requiresReview } =
  lossqExtractionQualityFromProfile(profile);

 if (
  score === null &&
  !status &&
  warnings.length === 0 &&
  criticalIssues.length === 0
 ) {
  return null;
 }

 const isCritical = requiresReview || status === "review_required";
 const isWarning = !isCritical && (status === "needs_attention" || warnings.length > 0);

 const title = isCritical
  ? "Review Required Before Relying on This Extraction"
  : isWarning
   ? "Extraction Needs Attention"
   : "Extraction Passed Quality Checks";

 const scoreLabel = score === null || score === undefined ? "Not scored" : `${score}/100`;

 const boxClass = isCritical
  ? "border-red-400/40 bg-red-500/10 text-red-100"
  : isWarning
   ? "border-amber-400/40 bg-amber-500/10 text-amber-100"
   : "border-emerald-400/40 bg-emerald-500/10 text-emerald-100";

 return (
  <div className={`mb-6 rounded-2xl border p-5 shadow-xl ${boxClass}`}>
   <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
    <div>
     <p className="text-sm font-bold uppercase tracking-[0.2em] opacity-80">
      LossQ Extraction QA
     </p>
     <h3 className="mt-1 text-xl font-black">{title}</h3>
     <p className="mt-2 text-sm opacity-90">
      Extraction score: <span className="font-bold">{scoreLabel}</span>
     </p>
    </div>

    <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm font-bold">
     Status: {status ? String(status).replaceAll("_", " ").toUpperCase() : "CHECKED"}
    </div>
   </div>

   {(criticalIssues.length > 0 || warnings.length > 0) && (
    <div className="mt-4 grid gap-3 md:grid-cols-2">
     {criticalIssues.length > 0 && (
      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
       <p className="mb-2 text-sm font-bold">Critical Issues</p>
       <ul className="list-disc space-y-1 pl-5 text-sm">
        {criticalIssues.map((item: string, index: number) => (
         <li key={`critical-${index}`}>{item}</li>
        ))}
       </ul>
      </div>
     )}

     {warnings.length > 0 && (
      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
       <p className="mb-2 text-sm font-bold">Warnings</p>
       <ul className="list-disc space-y-1 pl-5 text-sm">
        {warnings.map((item: string, index: number) => (
         <li key={`warning-${index}`}>{item}</li>
        ))}
       </ul>
      </div>
     )}
    </div>
   )}

   {isCritical && (
    <p className="mt-4 text-sm font-semibold opacity-90">
     Do not submit this account to a carrier until policy dates, policy numbers,
     claim numbers, and claim totals are reviewed.
    </p>
   )}
  </div>
 );
}


// LOSSQ_FRONTEND_BETA_GUARDRAILS_V1
function lossqCleanText(value: unknown): string {
 return String(value ?? "").replace(/\s+/g, " ").trim();
}

function lossqUpper(value: unknown): string {
 return lossqCleanText(value).toUpperCase();
}

function lossqLooksLikeRealClaim(value: unknown): boolean {
 const claimNumber = lossqUpper(value);

 if (!claimNumber) return false;

 const blockedExact = new Set([
  "NOTE",
  "NOTES",
  "METRIC",
  "VALUE",
  "FIELD",
  "LOSS SUMMARY",
  "UNDERWRITING NOTES",
  "TOTAL CLAIMS",
  "OPEN CLAIMS",
  "CLOSED CLAIMS",
  "TOTAL PAID",
  "TOTAL RESERVE",
  "TOTAL INCURRED",
  "LARGEST LOSS",
  "LOSS RATIO",
  "CURRENT PREMIUM",
  "EXPIRING PREMIUM",
  "TARGET RENEWAL PREMIUM",
  "PAYROLL",
  "REVENUE / SALES",
  "EMPLOYEE COUNT",
  "VEHICLE COUNT",
  "DRIVER COUNT",
  "PROPERTY TIV",
  "POLICY SCHEDULE",
  "EXPOSURE INPUTS",
  "ACCOUNT INFORMATION",
 ]);

 if (blockedExact.has(claimNumber)) return false;

 const blockedContains = [
  "FICTIONAL TEST",
  "DESIGNED TO TEST",
  "NOT AFFILIATED",
  "LOSS SUMMARY",
  "UNDERWRITING NOTES",
  "EXPOSURE INPUTS",
  "POLICY SCHEDULE",
  "ACCOUNT INFORMATION",
 ];

 if (blockedContains.some((item) => claimNumber.includes(item))) return false;

 if (!/\d/.test(claimNumber)) return false;

 return /[A-Z0-9]+[-_][A-Z0-9]+[-_]\d{2,4}[-_]\d{2,6}/.test(claimNumber)
  || /(CLM|CLAIM|GL|WC|AUTO|AU|PROP|PR|CP|CPL|PROPERTY|CY|BOP|UMB|CARGO|MTC|EPLI|DO|DNO|LIAB|LIQUOR|PL|PROF|PROFESSIONAL|GAR|GARAGE|GARAGEKEEPERS|ABUSE|MOLESTATION|SAM|SML|AANDM|SEXUAL|MISCONDUCT|SPECIALTY|CARE|DAYCARE)/.test(claimNumber);
}

function lossqClaimNumberFromRow(row: any): string {
 return lossqCleanText(
  row?.claim_number
  ?? row?.claimNumber
  ?? row?.claim_no
  ?? row?.claim
  ?? row?.claim_id
  ?? ""
 );
}

// LOSSQ_FRONTEND_CLAIM_FILTER_ACTIVE_V1
function lossqFilterRealClaims(rows: any): any[] {
 // LOSSQ_UNIVERSAL_VALID_BACKEND_CLAIM_FILTER_V2
 // Self-contained validator so Vercel does not depend on an external helper.
 // Keeps valid specialty claim lines like Liquor Liability, Cyber, Dealer Open Lot,
 // Inland Marine, Cargo, D&O, EPLI, Professional Liability, Umbrella, Garage, and Property.
 const rawRows = Array.isArray(rows) ? rows : [];

 const clean = (value: any) =>
  String(value ?? "")
  .replace(/\ufeff/g, "")
  .replace(/\s+/g, " ")
  .trim();

 const key = (value: any) =>
  clean(value)
  .toUpperCase()
  .replace(/[^A-Z0-9]+/g, "");

 return rawRows.filter((claim: any) => {
  if (!claim || typeof claim !== "object") return false;

  const claimNumber = clean(
   claim.claim_number ||
    claim.claimNumber ||
    claim["Claim Number"] ||
    claim["Claim #"] ||
    claim.claim_id ||
    ""
  );

  const claimKey = key(claimNumber);

  const blockedClaimNumbers = new Set([
   "",
   "CLAIM",
   "CLAIMS",
   "CLAIMNUMBER",
   "CLAIMNO",
   "CLAIMID",
   "TOTAL",
   "TOTALS",
   "SUMMARY",
    "LOSSSUMMARY",
    "CLAIMSDETAIL",
    "EXPOSUREPOLICYINFORMATION",
    "POLICYINFORMATION",
    "PROPERTYTIV",
    "CARRIERRESPONSEREVENUE",
    "REPORTBASIS",
    "CLOSEDCLAIMS",
    "OPENCLAIMS",
    "3YEARLOSSRATIO",
    "LOSSRATIO",
    "ALLEGESBOARD",
    "HEADER",
    "FIELD",
    "VALUE",
   ]);

   if (blockedClaimNumbers.has(claimKey)) return false;
   if (!/\d/.test(claimKey)) return false;

   const policyNumber = clean(claim.policy_number || claim.policyNumber || claim.policy || claim["Policy Number"]);
   const policyKey = key(policyNumber);
   const hasPolicy = Boolean(policyNumber);
   const hasLine = Boolean(clean(claim.line_of_business || claim.claim_type || claim.coverage || claim["Line of Business"]));
   const hasStatus = Boolean(clean(claim.status || claim.claim_status || claim["Status"]));
   const hasDate = Boolean(clean(claim.date_of_loss || claim.loss_date || claim.date_reported || claim["Date of Loss"]));
   const hasDescription = Boolean(clean(claim.description || claim.cause_of_loss || claim["Description"]));
   const hasClaimant = Boolean(clean(claim.claimant || claim.claimant_name || claim["Claimant"]));
   const fallbackPolicyKey = policyKey.startsWith("UPLOAD") || [
    "LINECOVERAGE",
    "LINEOFBUSINESS",
    "LINE",
    "POLICY",
   ].includes(policyKey);
   const policyOnlyClaimNumber = /^(UMB|GL|WC|BOP|PROP|CY|AUTO|PL|DOL|CARGO|EPLI|IM|CGL|CPP)[A-Z0-9]*\d/.test(claimKey);

   const paid = Number(claim.paid_amount ?? claim.paid ?? claim["Paid"] ?? 0) || 0;
   const reserve = Number(claim.reserve_amount ?? claim.reserve ?? claim["Reserve"] ?? 0) || 0;
   const incurred = Number(claim.total_incurred ?? claim.incurred ?? claim["Total Incurred"] ?? 0) || 0;
   const hasMoney = paid !== 0 || reserve !== 0 || incurred !== 0;

   if (fallbackPolicyKey && policyOnlyClaimNumber && !hasDate && !hasDescription && !hasClaimant) return false;

   return hasPolicy || hasLine || hasStatus || hasDate || hasDescription || hasClaimant || hasMoney;
  });
}

const CLAIMS_ANALYSIS_PAGE_SIZE = 6;

function lossqDateValue(...values: unknown[]): string {
 for (const value of values) {
  const raw = lossqCleanText(value);
  if (!raw || raw === "-" || raw.toLowerCase() === "not set") continue;
  return raw;
 }
 return "";
}

function lossqFormatDateSafe(...values: unknown[]): string {
 const raw = lossqDateValue(...values);
 if (!raw) return "Not set";

 const normalized = raw.replace(/\\/g, "/").replace(/\./g, "/").replace(/-/g, "/").trim();

 const mdy = normalized.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
 if (mdy) {
  const month = Number(mdy[1]);
  const day = Number(mdy[2]);
  let year = Number(mdy[3]);
  if (year < 100) year += year < 50 ? 2000 : 1900;
  if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
   return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
  }
 }

 const ymd = normalized.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
 if (ymd) {
  const year = Number(ymd[1]);
  const month = Number(ymd[2]);
  const day = Number(ymd[3]);
  if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
   return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
  }
 }

 return raw;
}

function lossqHumanUploadError(error: any): string {
 const detail = error?.detail ?? error?.message ?? error;

 if (typeof detail === "object" && detail !== null) {
  const message = detail.message || detail.error || detail.stage;
  if (message) return String(message);
 }

 const text = lossqCleanText(detail);

 if (!text || text.toLowerCase().includes("failed to fetch")) {
  return "Upload failed. Please try another file or contact support.";
 }

 return text;
}


// LOSSQ_EVALUATION_DATE_ALERT_BADGE_V1
// LOSSQ_EVALUATION_DATE_ALERT_RENDER_V1
function lossqParseDateForAge(value: unknown): Date | null {
 const raw = lossqCleanText(value);
 if (!raw || raw === "-" || raw.toLowerCase() === "not set") return null;

 const normalized = raw.replace(/\\/g, "/").replace(/\./g, "/").replace(/-/g, "/").trim();

 const mdy = normalized.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
 if (mdy) {
  const month = Number(mdy[1]);
  const day = Number(mdy[2]);
  let year = Number(mdy[3]);
  if (year < 100) year += year < 50 ? 2000 : 1900;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
 }

 const ymd = normalized.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
 if (ymd) {
  const year = Number(ymd[1]);
  const month = Number(ymd[2]);
  const day = Number(ymd[3]);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
 }

 const fallback = new Date(raw);
 return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function lossqEvaluationDateRaw(profileLike: any, policyRows: any[] = []): string {
 return lossqFirstValue(
  profileLike?.evaluation_date,
  profileLike?.valuation_date,
  profileLike?.loss_run_valuation_date,
  profileLike?.as_of_date,
  profileLike?.report_date,
  profileLike?.["Evaluation Date"],
  profileLike?.["Valuation Date"],
  profileLike?.["As Of Date"],
  profileLike?.["Report Date"],
  lossqFirstPolicyEvaluationDate(policyRows)
 );
}

function lossqEvaluationDateAgeDays(profileLike: any, policyRows: any[] = []): number | null {
 const raw = lossqEvaluationDateRaw(profileLike, policyRows);
 const parsed = lossqParseDateForAge(raw);
 if (!parsed) return null;

 const today = new Date();
 const start = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
 const end = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

 return Math.floor((end - start) / (1000 * 60 * 60 * 24));
}

function lossqBestPolicyExpirationDateRaw(profileLike: any, policyRows: any[] = []): any {
 const profileDate = lossqFirstValue(
  profileLike?.expiration_date,
  profileLike?.policy_expiration_date,
  profileLike?.expiry_date,
  profileLike?.expiration,
  profileLike?.expirationDate,
  profileLike?.policyExpirationDate,
  profileLike?.["Expiration Date"],
  profileLike?.["Policy Expiration Date"]
 );

 if (profileDate) return profileDate;

 const rows = Array.isArray(policyRows) ? policyRows : [];
 for (const row of rows) {
  const rowDate = lossqFirstValue(
   row?.expiration_date,
   row?.policy_expiration_date,
   row?.expiry_date,
   row?.expiration,
   row?.expirationDate,
   row?.policyExpirationDate,
   row?.["Expiration Date"],
   row?.["Policy Expiration Date"]
  );

  if (rowDate) return rowDate;
 }

 return "";
}

function lossqDaysUntilDate(value: any): number | null {
 const parsed = lossqParseDateForAge(value);
 if (!parsed) return null;

 const today = new Date();
 const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
 const targetUtc = Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());

 return Math.floor((targetUtc - todayUtc) / 86400000);
}

// LOSSQ_POLICY_EXPIRATION_ALERT_PRIORITY_V1
// LOSSQ_ALERT_RETURN_SHAPE_FIX_V1
function lossqEvaluationAlert(profileLike: any, policyRows: any[] = []) {
 const expirationRaw = lossqBestPolicyExpirationDateRaw(profileLike, policyRows);
 const daysUntilExpiration = lossqDaysUntilDate(expirationRaw);

 // LOSSQ_MISSING_POLICY_DATES_ALERT_V1
 // Policy lifecycle must be known before a loss run can be considered current.
 if (!expirationRaw || daysUntilExpiration === null) {
  return {
   status: "Policy Dates Missing",
   label: "Policy Dates Missing",
   tone: "red",
   message: "Policy effective/expiration dates could not be verified. Request a complete loss run with policy period before submitting to carriers.",
   detail: "Policy effective/expiration dates could not be verified. Request a complete loss run with policy period before submitting to carriers.",
  };
 }

 // Policy lifecycle comes first. A current valuation date does not make an expired policy current.
 if (daysUntilExpiration !== null && daysUntilExpiration < 0) {
  const expiredDays = Math.abs(daysUntilExpiration);

  return {
   status: "Policy Expired / Renewal Overdue",
   label: "Policy Expired / Renewal Overdue",
   tone: "red",
   message: `Policy expired ${expiredDays} day(s) ago. Request updated renewal loss runs before submitting to carriers.`,
   detail: `Policy expired ${expiredDays} day(s) ago. Request updated renewal loss runs before submitting to carriers.`,
  };
 }

 if (daysUntilExpiration !== null && daysUntilExpiration <= 30) {
  return {
   status: "Renewal Urgent",
   label: "Renewal Urgent",
   tone: "orange",
   message: `Policy expires in ${daysUntilExpiration} day(s). Request updated loss runs immediately before marketing.`,
   detail: `Policy expires in ${daysUntilExpiration} day(s). Request updated loss runs immediately before marketing.`,
  };
 }

 if (daysUntilExpiration !== null && daysUntilExpiration <= 90) {
  return {
   status: "Renewal Window",
   label: "Renewal Window",
   tone: "orange",
   message: `Policy expires in ${daysUntilExpiration} day(s). Updated loss runs should be requested for renewal marketing.`,
   detail: `Policy expires in ${daysUntilExpiration} day(s). Updated loss runs should be requested for renewal marketing.`,
  };
 }

 const raw = lossqEvaluationDateRaw(profileLike, policyRows);
 const ageDays = lossqEvaluationDateAgeDays(profileLike, policyRows);

 if (!raw || ageDays === null) {
  return {
   status: "Evaluation Date Missing",
   label: "Evaluation Date Missing",
   tone: "red",
   message: "Loss run valuation/evaluation date is missing. Request updated loss runs before submitting to carriers.",
   detail: "Loss run valuation/evaluation date is missing. Request updated loss runs before submitting to carriers.",
  };
 }

 if (ageDays <= 30) {
  return {
   status: "Current",
   label: "Current",
   tone: "green",
   message: `Loss run valuation date is ${ageDays} day(s) old.`,
   detail: `Loss run valuation date is ${ageDays} day(s) old.`,
  };
 }

 if (ageDays <= 60) {
  return {
   status: "Needs Refresh Soon",
   label: "Needs Refresh Soon",
   tone: "yellow",
   message: `Loss run valuation date is ${ageDays} day(s) old. Consider requesting an updated loss run before marketing.`,
   detail: `Loss run valuation date is ${ageDays} day(s) old. Consider requesting an updated loss run before marketing.`,
  };
 }

 if (ageDays <= 90) {
  return {
   status: "Refresh Recommended",
   label: "Refresh Recommended",
   tone: "orange",
   message: `Loss run valuation date is ${ageDays} day(s) old. Request an updated loss run before marketing.`,
   detail: `Loss run valuation date is ${ageDays} day(s) old. Request an updated loss run before marketing.`,
  };
 }

 return {
  status: "Outdated Loss Run",
  label: "Outdated Loss Run",
  tone: "red",
  message: `Loss run valuation date is ${ageDays} day(s) old. Request an updated loss run before submitting to carriers.`,
  detail: `Loss run valuation date is ${ageDays} day(s) old. Request an updated loss run before submitting to carriers.`,
 };
}


function EvaluationDateAlertBadge({ profileLike, policyRows }: { profileLike: any; policyRows: any[] }) {
 const alert = lossqEvaluationAlert(profileLike, policyRows);

 const toneClass =
  alert.tone === "green"
   ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
   : alert.tone === "yellow"
   ? "border-yellow-400/30 bg-yellow-500/10 text-yellow-100"
   : alert.tone === "orange"
   ? "border-orange-400/30 bg-orange-500/10 text-orange-100"
   : "border-red-400/30 bg-red-500/10 text-red-100";

 return (
  <div className={`mt-5 rounded-2xl border px-4 py-3 ${toneClass}`}>
   <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
    <p className="text-sm font-bold">{alert.label}</p>
    <p className="text-xs opacity-90">{alert.detail}</p>
   </div>
  </div>
 );
}


// LOSSQ_SAFE_CARRIER_DISPLAY_V1
function lossqBadCarrierDisplayValue(value: any): boolean {
 const clean = lossqCleanText(value).toLowerCase();

 if (!clean) return true;

 const badValues = new Set([
  "effective",
  "effective date",
  "expiration",
  "expiration date",
  "expiry",
  "expiry date",
  "policy",
  "policy number",
  "carrier",
  "writing carrier",
  "insured",
  "named insured",
  "producer",
  "agency",
  "not set",
  "none",
  "null",
  "-",
 ]);

 if (badValues.has(clean)) return true;

 if (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(clean)) return true;
 if (/^\d{4}[/-]\d{1,2}[/-]\d{1,2}$/.test(clean)) return true;

 return false;
}

function lossqSafeCarrierDisplay(profileLike: any): string {
 const values = [
  profileLike?.carrier_name,
  profileLike?.writing_carrier,
  profileLike?.carrier,
  profileLike?.insurance_carrier,
  profileLike?.underwriting_carrier,
  profileLike?.["Carrier"],
  profileLike?.["Writing Carrier"],
 ];

 for (const value of values) {
  if (!lossqBadCarrierDisplayValue(value)) {
   return lossqCleanText(value);
  }
 }

 return "-";
}

function lossqSafeWritingCarrierDisplay(profileLike: any): string {
 const values = [
  profileLike?.writing_carrier,
  profileLike?.carrier_name,
  profileLike?.carrier,
  profileLike?.insurance_carrier,
  profileLike?.underwriting_carrier,
  profileLike?.["Writing Carrier"],
  profileLike?.["Carrier"],
 ];

 for (const value of values) {
  if (!lossqBadCarrierDisplayValue(value)) {
   return lossqCleanText(value);
  }
 }

 return "-";
}


// LOSSQ_PRODUCING_AGENCY_DISPLAY_HELPER_V2
// LOSSQ_PRODUCING_AGENCY_DISPLAY_UI_V2
// Universal producer/agency display. Do not hardcode LossQ, a demo agency,
// a carrier, or a specific customer. Prefer true producing agency values,
// then fall back to the user's saved organization/company profile.
function lossqProducingAgencyFromObject(source: any) {
  // LOSSQ_PRODUCING_AGENCY_UPLOAD_FIRST_DASHBOARD_V1
  // Uploaded Producing Agency / Brokerage wins. Logged-in agency is fallback only.
  const cleanLocal = (value: any) => String(value || "").trim();

  const directUploadedKeys = [
    "producing_agency",
    "producingAgency",
    "brokerage",
    "broker",
    "producer",
    "producer_name",
    "producerName",
  ];

  const fallbackAgencyKeys = [
    "agency_name",
    "agencyName",
    "agency",
  ];

  const nestedSources = [
    source,
    source?.account_profile,
    source?.accountProfile,
    source?.profile,
    source?.uploadedProfile,
    source?.uploaded_profile,
    source?.loss_run_profile,
    source?.lossRunProfile,
  ].filter(Boolean);

  for (const item of nestedSources) {
    for (const key of directUploadedKeys) {
      const value = cleanLocal(item?.[key]);
      if (value && !["not set", "agency not set", "unknown", "none", "null"].includes(value.toLowerCase())) {
        return value;
      }
    }
  }

  for (const item of nestedSources) {
    for (const key of fallbackAgencyKeys) {
      const value = cleanLocal(item?.[key]);
      if (value && !["not set", "agency not set", "unknown", "none", "null"].includes(value.toLowerCase())) {
        return value;
      }
    }
  }

  const organizationFallback =
    cleanLocal(source?.organization?.agency_name) ||
    cleanLocal(source?.organization?.name) ||
    cleanLocal(source?.company_profile?.agency_name) ||
    cleanLocal(source?.agency_profile?.agency_name) ||
    cleanLocal(source?.dashboardIdentity?.organization?.name) ||
    cleanLocal(source?.dashboardIdentity?.agency_name) ||
    cleanLocal(source?.billingStatus?.organization?.name);

  return organizationFallback || "";
}


// LOSSQ_FRONTEND_DATE_LOCKDOWN_V1
// LOSSQ_FRONTEND_TARGETED_DATE_DISPLAY_V1
// LOSSQ_EXACT_ACCOUNT_POLICY_DATE_UI_V1
// LOSSQ_ACCOUNT_SNAPSHOT_EVALUATION_DATE_V1
// LOSSQ_POLICY_SCHEDULE_LINE_HELPER_UI_V1
function lossqFirstValue(...values: unknown[]): string {
 for (const value of values) {
  const cleaned = lossqCleanText(value);
  if (
   cleaned &&
   cleaned !== "-" &&
   cleaned.toLowerCase() !== "not set" &&
   cleaned.toLowerCase() !== "none" &&
   cleaned.toLowerCase() !== "null" &&
   cleaned.toLowerCase() !== "undefined"
  ) {
   return cleaned;
  }
 }
 return "";
}

function lossqEffectiveDateFromObject(obj: any): string {
 return lossqFormatDateSafe(
  obj?.effective_date,
  obj?.effectiveDate,
  obj?.effective,
  obj?.policy_effective_date,
  obj?.policyEffectiveDate,
  obj?.policy_effective,
  obj?.start_date,
  obj?.startDate
 );
}

function lossqExpirationDateFromObject(obj: any): string {
 return lossqFormatDateSafe(
  obj?.expiration_date,
  obj?.expirationDate,
  obj?.expiration,
  obj?.expiry_date,
  obj?.expiryDate,
  obj?.policy_expiration_date,
  obj?.policyExpirationDate,
  obj?.policy_expiration,
  obj?.end_date,
  obj?.endDate
 );
}

function lossqDateText(value: unknown): string {
 const formatted = lossqFormatDateSafe(value);
 return formatted || "Not set";
}

function lossqPolicyNumberFromObject(obj: any): string {
 return lossqFirstValue(
  obj?.policy_number,
  obj?.policyNumber,
  obj?.policy_no,
  obj?.policy,
  obj?.number
 ) || "Policy Not Set";
}

function lossqLineOfBusinessFromObject(obj: any): string {
 return lossqFirstValue(
  obj?.line_of_business,
  obj?.lineOfBusiness,
  obj?.policy_type,
  obj?.policyType,
  obj?.coverage,
  obj?.lob
 ) || "Line Not Set";
}


// LOSSQ_BETA_DASHBOARD_LABEL_V1
function lossqFormatBetaDate(value: any): string {
 if (!value) return "";

 try {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
   month: "short",
   day: "numeric",
   year: "numeric",
  });
 } catch {
  return "";
 }
}

function lossqIsBetaPlan(status: any): boolean {
 const plan = String(status?.plan || status?.organization?.plan || "").trim().toLowerCase();
 return plan === "beta" || plan === "beta_access" || plan === "early_access";
}

function lossqBetaAccessLabel(status: any): string {
 if (!lossqIsBetaPlan(status)) return "";

 const uploadLimit =
  status?.upload_limit ??
  status?.organization?.upload_limit ??
  status?.limits?.upload_limit ??
  "";

 const expiresRaw =
  status?.current_period_end ??
  status?.organization?.current_period_end ??
  status?.subscription?.current_period_end ??
  "";

 const expires = lossqFormatBetaDate(expiresRaw);

 const pieces = ["Beta Access"];

 if (uploadLimit !== "" && uploadLimit !== null && uploadLimit !== undefined) {
  pieces.push(`${uploadLimit} uploads`);
 }

 if (expires) {
  pieces.push(`Expires ${expires}`);
 }

 return pieces.join(" • ");
}



// LOSSQ_CLAIMS_COVERAGE_TRIGGER_DISPLAY_LABEL_V2

// LOSSQ_CLAIMS_COVERAGE_TRIGGER_DISPLAY_LABEL_V3

// LOSSQ_CLAIMS_POLICY_LINE_LABEL_V2

// LOSSQ_US_DASHBOARD_DISPLAY_DATE_V1
function lossqUsDashboardDisplayDateV1(value: any, source?: any) {
 try {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  const country = String(
   source?.market_country ||
   source?.marketCountry ||
   source?.country ||
   source?.market ||
   ""
  ).toUpperCase();

  const currency = String(
   source?.market_currency ||
   source?.marketCurrency ||
   source?.currency ||
   ""
  ).toUpperCase();

  const dateFormat = String(
   source?.market_date_format ||
   source?.marketDateFormat ||
   source?.date_format ||
   source?.effective_date_format ||
   ""
  ).toUpperCase();

  const region = String(
   source?.province ||
   source?.province_code ||
   source?.market_region_code ||
   source?.marketRegionCode ||
   ""
  ).toUpperCase();

  const isCanada =
   country.includes("CANADA") ||
   currency === "CAD" ||
   dateFormat === "DD/MM/YYYY" ||
   dateFormat === "YYYY/DD/MM" ||
   ["ON", "BC", "AB", "QC", "MB", "SK", "NS", "NB", "PE", "NL", "YT", "NU", "NT"].includes(region);

  const policyText = JSON.stringify(source?.policies || source?.policy_schedule || source?.policySchedule || source?.policy_number || "");

  const isUS =
   !isCanada &&
   (
    country === "US" ||
    country === "USA" ||
    country.includes("UNITED STATES") ||
    currency === "USD" ||
    dateFormat === "MM/DD/YYYY" ||
     /\b(GL|WC|BOP|UMB|CARGO|AUTO|PROP|IM)-\d{4}-/i.test(policyText) ||
     /\bCBB-MPL-[A-Z0-9-]+\b/i.test(policyText)
    );

  if (!isUS) return raw;

  let match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) return `${match[2]}/${match[3]}/${match[1]}`;

  match = raw.match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
  if (match) return `${match[2]}/${match[3]}/${match[1]}`;

  match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) return `${String(Number(match[1])).padStart(2, "0")}/${String(Number(match[2])).padStart(2, "0")}/${match[3]}`;

  return raw;
 } catch {
  return String(value ?? "");
 }
}

export default function DashboardPage() {

 useEffect(() => {


  // LOSSQ_DO_NOT_CLEAR_SAVED_PROFILES_ON_REFRESH_V1


  // Do not clear saved profiles/accounts/uploads on every dashboard refresh.


  // Saved files and active account selection must survive browser reloads.


 }, []);

 const router = useRouter();

 // LOSSQ_BETA_FEEDBACK_BUTTON_V2
 const openBetaFeedbackEmail = () => {
  const subject = encodeURIComponent("LossQ Beta Feedback / Issue Report");

  const body = encodeURIComponent(
   [
    "LossQ Beta Feedback / Issue Report",
    "",
    "What happened?",
    "",
    "",
    "What were you trying to do?",
    "",
    "",
    "Page URL:",
    typeof window !== "undefined" ? window.location.href : "Dashboard",
    "",
    "Date/Time:",
    new Date().toLocaleString(),
    "",
    "Browser:",
    typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
    "",
    "Screenshots attached: Yes / No",
   ].join("\n")
  );

  window.location.href = `mailto:support@lossq.com?subject=${subject}&body=${body}`;
 };


  const [activeTool, setActiveTool] = useState<ToolKey>("overview");
  const [dashboardLanguage, setDashboardLanguage] = useState("english");
  const dashboardText = lossqDashboardLanguageText(dashboardLanguage);
  const dashboardLanguageLabel = lossqDashboardLanguageLabel(dashboardLanguage);

  useEffect(() => {
   if (typeof window === "undefined") return;

   const loadLanguagePreference = () => {
    setDashboardLanguage(lossqReadLanguagePreference());
   };

   loadLanguagePreference();
   window.addEventListener("storage", loadLanguagePreference);
   window.addEventListener("lossq-language-output-change", loadLanguagePreference);

   return () => {
    window.removeEventListener("storage", loadLanguagePreference);
    window.removeEventListener("lossq-language-output-change", loadLanguagePreference);
   };
  }, []);


// LOSSQ_CLAIM_ANALYSIS_SORTABLE_TABLE_V1
 const [claimAnalysisSort, setClaimAnalysisSort] = useState<{
  key: string;
  direction: "asc" | "desc";
 }>({
  key: "total",
  direction: "desc",
 });
 const [claimAnalysisPage, setClaimAnalysisPage] = useState(1);

useEffect(() => {
  if (typeof window === "undefined") return;

  const toolParam = new URLSearchParams(window.location.search).get("tool");
  const allowedTools: ToolKey[] = [
   "overview",
   "profiles",
   "upload",
   "exposure-inputs",
   "renewal-risk",
   "decision",
   "carrier-appetite",
   "submission-readiness",
   "carrier-match",
   "premium-forecast",
   "submission-builder",
   "summary",
   "memo",
   "charts",
   "claims",
  ];

  if (toolParam && allowedTools.includes(toolParam as ToolKey)) {
   setActiveTool(toolParam as ToolKey);
  }
 }, []);

 const [claims, setClaims] = useState<any[]>([]);
 const [isUploading, setIsUploading] = useState(false);
 const activeProfileRef = useRef<any>({});
 const dashboardLoadingRef = useRef(false);
 const loadVersionRef = useRef(0);
 const [summary, setSummary] = useState<any>({});
 const [decision, setDecision] = useState<any>({});
 const [carrierAppetite, setCarrierAppetite] = useState<any>({});
 const [submissionReadiness, setSubmissionReadiness] = useState<any>({});
 const [carrierMatch, setCarrierMatch] = useState<any>({});
 const [premiumForecast, setPremiumForecast] = useState<any>({});
 const [submissionBuilder, setSubmissionBuilder] = useState<any>({});
 const [timeline, setTimeline] = useState<any>({});
 // LOSSQ_TRUE_LAZY_LOADING_V1
 const [lazyLoadedTools, setLazyLoadedTools] = useState<Record<string, boolean>>({});
 const [lazyToolLoading, setLazyToolLoading] = useState<Record<string, boolean>>({});
 const [profile, setProfile] = useState<any>({});
 const [profiles, setProfiles] = useState<any[]>([]);
 // LOSSQ_BLANK_WORKSPACE_MODE_V1
 const [blankWorkspaceMode, setBlankWorkspaceMode] = useState(false);
function getAccountDisplayName(item: any) {
 return (
  item?.business_name ||
  item?.insured ||
  item?.named_insured ||
  item?.account_name ||
  item?.customer_name ||
  item?.company_name ||
  item?.name ||
  ""
 );
}

function normalizeProfileName(item: any) {
 const accountName = getAccountDisplayName(item);

 return {
 ...item,
  business_name: accountName || item?.business_name || "",
  insured: item?.insured || accountName || "",
 };
}
 const [files, setFiles] = useState<FileList | null>(null);


 const [message, setMessage] = useState("");

 // LOSSQ_AUTO_CLEAR_MESSAGE_AFTER_5_SECONDS_V1
 useEffect(() => {
  if (!message) return;

  const timer = window.setTimeout(() => {
   setMessage("");
  }, 5000);

  return () => window.clearTimeout(timer);
 }, [message]);

 const [billingStatus, setBillingStatus] = useState<any>({});

 // LOSSQ_DASHBOARD_IDENTITY_ORGANIZATION_V1
 // /auth/me returns the logged-in user's organization name and agency profile fields.
 // Use it as the dashboard-wide producing agency fallback without hardcoding.
 const [dashboardIdentity, setDashboardIdentity] = useState<any>({});

 const betaAccessLabel = lossqBetaAccessLabel(billingStatus);
 const [billingLoaded, setBillingLoaded] = useState(false);
 const [showNewUserWelcome, setShowNewUserWelcome] = useState(false);
 const [newUserWelcomeName, setNewUserWelcomeName] = useState("");
 const [authReady, setAuthReady] = useState(false);
 const [dashboardLoading, setDashboardLoading] = useState(true);
 const [dashboardError, setDashboardError] = useState("");

 const [copilotOpen, setCopilotOpen] = useState(false);
 const [copilotQuestion, setCopilotQuestion] = useState("");
 const [copilotAnswer, setCopilotAnswer] = useState("");
 const [copilotLoading, setCopilotLoading] = useState(false);
 const [selectedClaimDetail, setSelectedClaimDetail] = useState<any | null>(null);

 useEffect(() => {
  if (typeof window === "undefined") return;

  const toolParam = new URLSearchParams(window.location.search).get("tool");

  if (toolParam !== "claims") return;

  const cachedClaim = getCachedSelectedClaim();

  if (cachedClaim) {
   setSelectedClaimDetail(cachedClaim);
  }
 }, []);


 const [renewalMemo, setRenewalMemo] = useState("");
 const [memoLoading, setMemoLoading] = useState(false);

 useEffect(() => {
  async function validateSession() {
   const token = sessionStorage.getItem("lossq_tab_token") || localStorage.getItem("lossq_token");
   const loginTime = localStorage.getItem("lossq_login_time");

   if (!token) {
    router.replace("/login?fresh=1");
    return;
   }

   if (!loginTime) {
    localStorage.setItem("lossq_login_time", Date.now().toString());
   }

   if (loginTime) {
    const expired = Date.now() - Number(loginTime) > SESSION_TIMEOUT_MS;

    if (expired) {
     clearSession();
     router.replace("/login?expired=1");
     return;
    }
   }

   try {
    const validateRes = await lossqFetchWithTimeout(`${API}/auth/validate`, {
     headers: {
      Authorization: `Bearer ${token}`,
     },
    }, 5000);

    if (validateRes.status === 401 || validateRes.status === 403) {
     clearSession();
     router.replace("/login?expired=1");
     return;
    }
   } catch {
    setMessage("Session validation skipped. Backend validation unavailable.");
   }

   // LOSSQ_DASHBOARD_POST_PAYMENT_ONBOARDING_GATE_CALL_V1
   if (lossqDashboardPostPaymentOnboardingRequiredV1()) {
    const localProfileComplete = lossqCompanyProfileSetupAlreadyCompleteInBrowser();
    const backendProfileComplete = localProfileComplete
     ? true
     : await lossqDashboardBackendProfileCompleteV1(API, token);

    if (!backendProfileComplete) {
     try {
      sessionStorage.setItem("lossq_next_after_onboarding", "/dashboard?welcome=1");
      sessionStorage.setItem("lossq_welcome", "1");
      localStorage.setItem("lossq_new_user_welcome", "1");
      localStorage.removeItem("lossq_new_user_welcome_seen");
     } catch {}

     router.replace("/onboarding?from=billing");
     return;
    }

    lossqDashboardClearPostPaymentOnboardingFlagsV1();
   }

   setAuthReady(true);
   setDashboardLoading(false);
   void loadDashboard(getCachedSelectedPolicy(), false, false);
  }

  validateSession();
 }, []);

 useEffect(() => {
  if (typeof window === "undefined") return;

  const validTools = [
   "overview",
   "profiles",
   "upload",
   "exposure-inputs",
   "submission-builder",
   "renewal-risk",
   "premium-forecast",
   "decision",
   "appetite",
   "readiness",
   "carrier-match",
   "summary",
   "memo",
   "charts",
   "claims",
  ];

  const toolFromUrl = new URLSearchParams(window.location.search).get("tool");
  const toolFromStorage = localStorage.getItem("lossq_active_tool");
  const nextTool = toolFromUrl || toolFromStorage;

  if (nextTool && validTools.includes(nextTool)) {
   setActiveTool(nextTool as ToolKey);
  }
 }, []);

 function clearSession() {
  localStorage.removeItem("lossq_token");
  sessionStorage.removeItem("lossq_tab_token");
  localStorage.removeItem("lossq_user");
  localStorage.removeItem("lossq_login_time");
  sessionStorage.removeItem("lossq_welcome");
 }

 function getToken() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("lossq_tab_token");
 }

 function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
 }

 // LOSSQ_FRONTEND_SINGLE_SESSION_WATCHER_V1
 function handleSessionExpiredElsewhere() {
  clearSession();

  try {
   sessionStorage.setItem(
    "lossq_session_message",
    "Session expired because this account was signed in somewhere else."
   );
  } catch {
   // ignore storage errors
  }

  if (typeof window !== "undefined") {
   window.location.href = "/login?expired=shared";
   return;
  }

  router.replace("/login?expired=shared");
 }

 useEffect(() => {
  if (typeof window === "undefined") return;

  let stopped = false;

  // LOSSQ_FRONTEND_TAB_TOKEN_SNAPSHOT_V1
  // Keep the token that this dashboard tab opened with.
  // This prevents another tab/window in the same browser profile from overwriting
  // localStorage and making the old tab appear valid.
  const tabToken = sessionStorage.getItem("lossq_tab_token");

  async function checkActiveSession() {
   const token = tabToken;

   if (!token || stopped) return;

   try {
    // LOSSQ_SESSION_CHECK_CORS_SAFE_V1
    // Keep this request simple. Extra Cache-Control / Pragma headers trigger
    // stricter browser preflight checks and can fail CORS on Railway.
    const res = await fetch(`${API}/auth/me?session_check=${Date.now()}`, {
     method: "GET",
     headers: {
      Authorization: `Bearer ${token}`,
     },
     cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
     if (!stopped) {
      handleSessionExpiredElsewhere();
     }
    }
   } catch {
    // Do not log users out for temporary network issues.
   }
  }

  const intervalId = window.setInterval(checkActiveSession, 5000);

  const handleFocus = () => {
   checkActiveSession();
  };

  const handleVisibilityChange = () => {
   if (document.visibilityState === "visible") {
    checkActiveSession();
   }
  };

  // LOSSQ_FRONTEND_SINGLE_SESSION_CLICK_CHECK_V1
  const handleUserActivity = () => {
   checkActiveSession();
  };

  window.addEventListener("focus", handleFocus);
  window.addEventListener("click", handleUserActivity);
  window.addEventListener("touchstart", handleUserActivity);
  document.addEventListener("visibilitychange", handleVisibilityChange);

  checkActiveSession();

  return () => {
   stopped = true;
   window.clearInterval(intervalId);
   window.removeEventListener("focus", handleFocus);
   window.removeEventListener("click", handleUserActivity);
   window.removeEventListener("touchstart", handleUserActivity);
   document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
 }, []);


 // LOSSQ_NAMED_WELCOME_BANNER_V1
 function getNewUserWelcomeName() {
  if (typeof window === "undefined") return "";

  const firstNameOnly = (value: unknown) => {
   const raw = String(value || "").trim();
   if (!raw || raw.includes("@")) return "";
   const first = raw.split(/\s+/)[0]?.replace(/[,.;:]+$/g, "") || "";
   return first.includes("@") ? "" : first;
  };

  const storedName =
   sessionStorage.getItem("lossq_welcome_name") ||
   localStorage.getItem("lossq_new_user_welcome_name") ||
   "";

  const storedFirstName = firstNameOnly(storedName);
  if (storedFirstName) return storedFirstName;

  try {
   const rawUser = localStorage.getItem("lossq_user");
   const user = rawUser ? JSON.parse(rawUser) : null;
   return (
    firstNameOnly(user?.first_name) ||
    firstNameOnly(user?.firstName) ||
    firstNameOnly(user?.given_name) ||
    firstNameOnly(user?.name) ||
    ""
   );
  } catch {
   return "";
  }
 }


 // LOSSQ_NEW_USER_WELCOME_FINAL_V1
 useEffect(() => {
  if (typeof window === "undefined") return;

  const params = new URLSearchParams(window.location.search);
  const welcomeParam = params.get("welcome");
  const pendingWelcome =
   sessionStorage.getItem("lossq_welcome") ||
   localStorage.getItem("lossq_new_user_welcome");

  const seen = localStorage.getItem("lossq_new_user_welcome_seen");

  if (
   !seen &&
   (welcomeParam === "1" ||
    pendingWelcome === "1" ||
    pendingWelcome === "true" ||
    pendingWelcome === "new-user")
  ) {
   setNewUserWelcomeName(getNewUserWelcomeName());
   setShowNewUserWelcome(true);

   if (welcomeParam) {
    params.delete("welcome");
    const cleanUrl = `${window.location.pathname}${
     params.toString() ? `?${params.toString()}` : ""
    }`;
    window.history.replaceState({}, "", cleanUrl);
   }
  }
 }, []);

 function dismissNewUserWelcome() {
  if (typeof window !== "undefined") {
   localStorage.setItem("lossq_new_user_welcome_seen", Date.now().toString());
   localStorage.removeItem("lossq_new_user_welcome");
   localStorage.removeItem("lossq_new_user_welcome_name");
   sessionStorage.removeItem("lossq_welcome");
   sessionStorage.removeItem("lossq_welcome_name");
  }

  setShowNewUserWelcome(false);
 }


 // LOSSQ_PACKAGE_FUNCTION_LIMITS_DASHBOARD_V1
 useEffect(() => {
  if (!authReady) return;

  async function loadBillingStatusForLimits() {
   try {
    const res = await lossqFetchWithTimeout(`${API}/billing/status`, {
     headers: authHeaders(),
    }, 5000);

    const data = res.ok ? ((await safeJson(res)) || {}) : {};
    setBillingStatus(data);
   } catch {
    setBillingStatus({});
   } finally {
    setBillingLoaded(true);
   }
  }

  loadBillingStatusForLimits();
 }, [authReady]);

 // LOSSQ_DASHBOARD_IDENTITY_ORGANIZATION_V1
 useEffect(() => {
  if (!authReady) return;

  let stopped = false;

  async function loadDashboardIdentity() {
   try {
    const res = await fetch(`${API}/auth/me`, {
     method: "GET",
     headers: authHeaders(),
    });

    const data = res.ok ? ((await safeJson(res)) || {}) : {};

    if (!stopped) {
     setDashboardIdentity(data);
     console.log("LOSSQ_DASHBOARD_IDENTITY_ORGANIZATION_DEBUG", {
      organization: data?.organization,
      user: data?.user,
     });
    }
   } catch {
    if (!stopped) setDashboardIdentity({});
   }
  }

  loadDashboardIdentity();

  return () => {
   stopped = true;
  };
 }, [authReady]);

 function normalizeDashboardPlan(plan: any) {
  const clean = String(plan || "free").trim().toLowerCase();

  if (clean === "founder" || clean === "founding" || clean === "founding agency") {
   return "founding_agency";
  }

  if (clean === "pro") return "professional";
  if (clean === "enterprise") return "agency";
  if (clean === "beta" || clean === "beta_access" || clean === "early_access") return "beta";

  return LOSSQ_PLAN_FUNCTION_LIMITS[clean] ? clean : "free";
 }

 function getDashboardPlan() {
  return normalizeDashboardPlan(
   billingStatus?.plan ||
    billingStatus?.subscription_plan ||
    billingStatus?.plan_name ||
    "free"
  );
 }


 // LOSSQ_DASHBOARD_PAYMENT_GATE_V1
 const PAID_DASHBOARD_PLANS = new Set([

  "beta",
  "starter",
  "professional",
  "agency",
  "founding_agency",
 ]);

 const ACTIVE_DASHBOARD_BILLING_STATUSES = new Set([
  "active",
  "paid",
 ]);

 function normalizeDashboardBillingStatus(status: any) {
  const clean = String(status || "").trim().toLowerCase();
  return clean || "unpaid";
 }

 function getDashboardBillingStatus() {
  return normalizeDashboardBillingStatus(
   billingStatus?.subscription_status ||
    billingStatus?.status ||
    billingStatus?.billing_status ||
    billingStatus?.organization?.subscription_status
  );
 }

 function isDashboardBillingUnlocked() {
  if (!billingLoaded) return false;

  const plan = getDashboardPlan();
  const status = getDashboardBillingStatus();

  return PAID_DASHBOARD_PLANS.has(plan) && ACTIVE_DASHBOARD_BILLING_STATUSES.has(status);
 }

 function getDashboardPaymentLockMessage() {
  const plan = getDashboardPlan();
  const status = getDashboardBillingStatus();

  if (!PAID_DASHBOARD_PLANS.has(plan)) {
   return "A paid LossQ subscription or approved beta access is required before you can access the dashboard.";
  }

  return `Your ${plan} subscription is currently ${status}. Please update billing to continue using the dashboard.`;
 }

 // LOSSQ_MERGE_SERVER_AND_LOCAL_PLAN_FEATURES_V1
 function getDashboardPlanFeatures() {
  const serverFeatures = Array.isArray(billingStatus?.features)
   ? billingStatus.features.map((item: any) => String(item))
   : [];

  const localFeatures =
   LOSSQ_PLAN_FUNCTION_LIMITS[getDashboardPlan()] ||
   LOSSQ_PLAN_FUNCTION_LIMITS.free ||
   [];

  return Array.from(new Set([...localFeatures,...serverFeatures]));
 }

 function canUseFeature(feature: string) {
  if (!billingLoaded) return true;

  const features = getDashboardPlanFeatures();
  return features.includes(feature);
 }

 function canUseTool(tool: ToolKey) {
  const feature = LOSSQ_TOOL_REQUIRED_FEATURE[String(tool)];
  if (!feature) return true;
  return canUseFeature(feature);
 }

 function getLockedFeatureMessage(tool: ToolKey) {
  const feature = LOSSQ_TOOL_REQUIRED_FEATURE[String(tool)] || String(tool);
  const label = LOSSQ_FEATURE_LABELS[feature] || feature;
  const plan = billingStatus?.plan_limits?.label || billingStatus?.label || getDashboardPlan();

  return `${label} is not included in the current ${plan} package. Upgrade the account package to unlock this function.`;
 }


 // LOSSQ_IDLE_TIMEOUT_60_MINUTES_V1
 useEffect(() => {
  if (typeof window === "undefined") return;

  const IDLE_LIMIT_MS = 60 * 60 * 1000;
  const ACTIVITY_KEY = "lossq_last_activity_at";
  const TIMEOUT_MESSAGE_KEY = "lossq_session_timeout_message";

  let timeoutId: number | null = null;
  let lastWrite = 0;

  function hasActiveToken() {
   return Boolean(sessionStorage.getItem("lossq_tab_token"));
  }

  function expireIdleSession() {
   if (!hasActiveToken()) return;

   sessionStorage.setItem(
    TIMEOUT_MESSAGE_KEY,
    "Your session timed out after 60 minutes of inactivity. Please log in again."
   );

   clearSession();
   router.replace("/login?timeout=1");
  }

  function scheduleIdleCheck() {
   if (timeoutId) window.clearTimeout(timeoutId);

   if (!hasActiveToken()) return;

   const lastActivity = Number(localStorage.getItem(ACTIVITY_KEY) || Date.now());
   const elapsed = Date.now() - lastActivity;
   const remaining = Math.max(IDLE_LIMIT_MS - elapsed, 0);

   timeoutId = window.setTimeout(() => {
    const latestActivity = Number(localStorage.getItem(ACTIVITY_KEY) || 0);

    if (Date.now() - latestActivity >= IDLE_LIMIT_MS) {
     expireIdleSession();
     return;
    }

    scheduleIdleCheck();
   }, remaining || 1000);
  }

  function markActivity() {
   if (!hasActiveToken()) return;

   const now = Date.now();

   // Avoid writing localStorage constantly during mousemove.
   if (now - lastWrite < 30000) return;

   lastWrite = now;
   localStorage.setItem(ACTIVITY_KEY, String(now));
   scheduleIdleCheck();
  }

  function handleStorage(event: StorageEvent) {
   if (event.key === ACTIVITY_KEY) {
    scheduleIdleCheck();
   }
  }

  if (!localStorage.getItem(ACTIVITY_KEY)) {
   localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
  }

  const events = ["click", "keydown", "mousemove", "scroll", "touchstart"];

  events.forEach((eventName) => {
   window.addEventListener(eventName, markActivity, { passive: true });
  });

  window.addEventListener("storage", handleStorage);
  scheduleIdleCheck();

  return () => {
   if (timeoutId) window.clearTimeout(timeoutId);

   events.forEach((eventName) => {
    window.removeEventListener(eventName, markActivity);
   });

   window.removeEventListener("storage", handleStorage);
  };
 }, [router]);

 // LOSSQ_PERSIST_ACTIVE_TOOL_V1
 function changeActiveTool(tool: ToolKey) {
  if (!canUseTool(tool)) {
   setMessage(getLockedFeatureMessage(tool));
   setActiveTool("overview");
   return;
  }

  setActiveTool(tool);

  if (typeof window !== "undefined") {
   localStorage.setItem("lossq_active_tool", tool);
   const url = new URL(window.location.href);
   url.searchParams.set("tool", tool);
   window.history.replaceState({}, "", url.toString());
  }
 }

 function normalizeProfilesForWorkspace(incomingProfiles: AnyObject[]) {
 const cleanedIncoming = (incomingProfiles || [])
 .filter(Boolean)
 .map((item) => normalizeProfileName(item))
 .map((item) => {
   const safePolicyNumber = chooseSafePolicyNumber(
    item?.policy_number,
    item?.account_number,
    item?.customer_number
   );

   return {
   ...item,
    policy_number: safePolicyNumber || "",
    account_number: item?.account_number || item?.customer_number || "",
    customer_number: item?.customer_number || item?.account_number || "",
   };
  });

 const seen = new Set<string>();

 return cleanedIncoming.filter((item) => {
  const safePolicy = chooseSafePolicyNumber(
   item?.account_number,
   item?.customer_number,
   item?.policy_number
  );

  const key =
   item?.id ||
   item?.account_number ||
   item?.customer_number ||
   safePolicy ||
   `${getAccountDisplayName(item)}-${item?.carrier_name || item?.writing_carrier || ""}`;

  if (!key) return false;

  const normalizedKey = String(key).trim().toUpperCase();

  if (seen.has(normalizedKey)) return false;

  seen.add(normalizedKey);
  return true;
 });
}

function replaceProfileList(incomingProfiles: AnyObject[]) {
 const next = normalizeProfilesForWorkspace(incomingProfiles);
 setProfiles(next);
 setCachedProfiles(next);
 return next;
}

function updateProfileList(incomingProfiles: AnyObject[]) {
 setProfiles((prev) => {
  const next = normalizeProfilesForWorkspace([
   ...(incomingProfiles || []),
   ...prev.map((item) => normalizeProfileName(item)),
  ]);

  setCachedProfiles(next);
  return next;
 });
}


async function loadProfileList() {
  try {
   const cachedProfiles = getCachedProfiles();

   if (Array.isArray(cachedProfiles) && cachedProfiles.length > 0) {
    const normalizedCached = cachedProfiles.map((item: AnyObject) =>
     normalizeProfileName(item)
    );
    setProfiles(normalizedCached);
   }

   const profilesRes = await lossqFetchWithTimeout(`${API}/account-profile/all`, {
    headers: authHeaders(),
   }, 7000);

   if (profilesRes.status === 401 || profilesRes.status === 403) {
    clearSession();
    router.replace("/login?expired=1");
    return;
   }

   if (!profilesRes.ok) {
    return getCachedProfiles();
   }

   const data = await safeJson(profilesRes);


   let serverProfiles = Array.isArray(data)


    ? data


    : Array.isArray(data?.profiles)


    ? data.profiles


    : [];



   // LOSSQ_UPLOAD_HISTORY_FALLBACK_INSIDE_LOAD_PROFILE_LIST_V1


   // Browser cache disappears after logout/login. If account-profile/all is empty,


   // use persistent upload history so saved uploaded files still appear.


   if (!Array.isArray(serverProfiles) || serverProfiles.length === 0) {


    try {


     const historyRes = await lossqFetchWithTimeout(`${API}/upload-history/`, {


      headers: authHeaders(),


     }, 5000);



     if (historyRes.ok) {


      const historyData = await safeJson(historyRes);



      const historyRows = Array.isArray(historyData)


       ? historyData


       : Array.isArray(historyData?.uploads)


       ? historyData.uploads


       : Array.isArray(historyData?.history)


       ? historyData.history


       : Array.isArray(historyData?.items)


       ? historyData.items


       : [];



      serverProfiles = historyRows


       .map((item: AnyObject) => {


        const fallbackProfile = item?.profile || item?.account_profile || item?.accountProfile || item?.metadata || {};



        const businessName = String(


         item?.business_name ||


          item?.businessName ||


          item?.insured_name ||


          item?.insuredName ||


          fallbackProfile?.business_name ||


          fallbackProfile?.businessName ||


          fallbackProfile?.insured_name ||


          fallbackProfile?.insuredName ||


          item?.filename ||


          item?.file_name ||


          item?.original_filename ||


          "Uploaded loss run"


        ).trim();



        const policyNumber = lossqChooseActualPolicyNumber(


         item?.policy_number,


         item?.policyNumber,


         fallbackProfile?.policy_number,


         fallbackProfile?.policyNumber,


         fallbackProfile?.main_policy,


         fallbackProfile?.mainPolicy


        );



        const carrierName = String(


         item?.carrier_name ||


          item?.carrierName ||


          item?.writing_carrier ||


          item?.writingCarrier ||


          item?.carrier ||


          fallbackProfile?.carrier_name ||


          fallbackProfile?.carrierName ||


          fallbackProfile?.writing_carrier ||


          fallbackProfile?.writingCarrier ||


          fallbackProfile?.carrier ||


          ""


        ).trim();



        const policies =


         Array.isArray(item?.policies) ? item.policies :


         Array.isArray(item?.policy_schedule) ? item.policy_schedule :


         Array.isArray(item?.policySchedule) ? item.policySchedule :


         Array.isArray(fallbackProfile?.policies) ? fallbackProfile.policies :


         Array.isArray(fallbackProfile?.policy_schedule) ? fallbackProfile.policy_schedule :


         Array.isArray(fallbackProfile?.policySchedule) ? fallbackProfile.policySchedule :


         [];



        return normalizeProfileName({


         ...fallbackProfile,


         ...item,


         id: item?.profile_id || item?.account_profile_id || item?.accountProfileId || item?.id,


         business_name: businessName,


         insured_name: businessName,


         display_name: businessName,


         account_name: businessName,


         policy_number: policyNumber || String(item?.policy_number || fallbackProfile?.policy_number || "").trim(),


         policyNumber: policyNumber || String(item?.policyNumber || fallbackProfile?.policyNumber || "").trim(),


         carrier_name: carrierName,


         carrierName: carrierName,


         writing_carrier: carrierName,


         writingCarrier: carrierName,


         policies,


         policy_schedule: policies,


         policySchedule: policies,


         lossq_upload_history_fallback: true,


        });


       })


       .filter(Boolean);


     }


    } catch (historyFallbackError) {


     console.log("LOSSQ_UPLOAD_HISTORY_FALLBACK_INSIDE_LOAD_PROFILE_LIST_V1_ERROR", historyFallbackError);


    }


   }



   return replaceProfileList(serverProfiles);
  } catch {
   // Keep dashboard usable if profile list fetch fails.
   return getCachedProfiles();
  }
 }

 function newBlankProfile() {
  resetActiveWorkspace("New blank account profile started.");
  setActiveTool("profiles");
 }

 function resetActiveWorkspace(messageText?: string) {
  // Blank workspace must not inherit any old file/profile/policy/claim context.
  setBlankWorkspaceMode(true);
  activeProfileRef.current = {};

  setProfile({
   business_name: "",
   carrier_name: "",
   writing_carrier: "",
   agency_name: "",
   account_number: "",
   customer_number: "",
   producer_number: "",
   policy_number: "",
   effective_date: "",
   expiration_date: "",
   evaluation_date: "",
   policies: [],
   validation: {},
   raw_text_preview: "",
  });

  setClaims(lossqFilterRealClaims([]));
  setSummary({});
  setDecision({});
  setCarrierAppetite({});
  setSubmissionReadiness({});
  setCarrierMatch({});
  setPremiumForecast({});
  setSubmissionBuilder({});
  setTimeline({});
  setLazyLoadedTools({});
  setLazyToolLoading({});
  setRenewalMemo("");
  setCopilotAnswer("");
  setSelectedClaimDetail(null);

  clearCachedSelectedPolicy();
  clearCachedSelectedClaim();
  clearCachedLastUploadReview();
  clearCachedCurrentUpload();

  if (messageText) {
   setMessage(messageText);
  }
 }

 async function loadDashboard(policyNumberOverride?: string, skipProfileList = false, showBlockingLoader = true) {
  if (!getToken()) {
   router.replace("/login?fresh=1");
   return;
  }

  if (showBlockingLoader) setDashboardLoading(true);
  const myVersion = ++loadVersionRef.current;
  setDashboardError("");

  const cachedPolicyNumber = getCachedSelectedPolicy();
  const requestedPolicyNumber = normalizePolicyNumber(policyNumberOverride || cachedPolicyNumber);

  try {
   const loadedProfiles = !skipProfileList ? await loadProfileList() : getCachedProfiles();

  // Pre-load ref from cache immediately so filteredVisibleClaims has correct policies on first render
  if (requestedPolicyNumber) {
   const earlyMatch = getCachedProfiles().find((p: any) =>
    normalizePolicyNumber(p?.policy_number) === requestedPolicyNumber ||
    (p?.policies || []).some((pol: any) => normalizePolicyNumber(pol?.policy_number) === requestedPolicyNumber)
   );
   if (earlyMatch && (earlyMatch.policies || []).length > 0) {
    activeProfileRef.current = earlyMatch;
   }
  }

   let activeProfile = profile;

   if (requestedPolicyNumber) {
    const selectedRes = await lossqFetchWithTimeout(
     `${API}/account-profile/policy/${encodeURIComponent(requestedPolicyNumber)}`,
     { headers: authHeaders() },
     7000
    );

    if (selectedRes.status === 401 || selectedRes.status === 403) {
     clearSession();
     router.replace("/login?expired=1");
     return;
    }

    if (selectedRes.ok) {
     const fetchedProfile = (await safeJson(selectedRes)) || {};
     const cachedMatch = getCachedProfiles().find(
      (item) => normalizePolicyNumber(item?.policy_number) === requestedPolicyNumber
     );

     activeProfile = {
     ...(cachedMatch || {}),
     ...fetchedProfile,
      policies:
       ((fetchedProfile?.policies?.length || 0) >= (cachedMatch?.policies?.length || 0)
        ? fetchedProfile?.policies
        : cachedMatch?.policies) ||
       fetchedProfile?.policies ||
       cachedMatch?.policies ||
       profile?.policies ||
       [],
      validation:
       fetchedProfile?.validation ||
       cachedMatch?.validation ||
       profile?.validation ||
       {},
     };

     setBlankWorkspaceMode(false);
     activeProfileRef.current = activeProfile || {};
     setProfile(activeProfile || {});
     if (activeProfile?.policy_number) {
      updateProfileList([activeProfile]);
     }
    } else {
     const cachedMatch = getCachedProfiles().find(
      (item) => normalizePolicyNumber(item?.policy_number) === requestedPolicyNumber
     );

     if (cachedMatch) {
 activeProfile = normalizeProfileName(cachedMatch);
 setBlankWorkspaceMode(false);
 setProfile(activeProfile);
}
    }
   } else if (Array.isArray(loadedProfiles) && loadedProfiles.length === 0) {
    activeProfile = {};
    activeProfileRef.current = {};
    setBlankWorkspaceMode(true);
    setProfile({});
   } else {
    const profileRes = await lossqFetchWithTimeout(`${API}/account-profile/`, {
     headers: authHeaders(),
    }, 7000);

    if (profileRes.status === 401 || profileRes.status === 403) {
     clearSession();
     router.replace("/login?expired=1");
     return;
    }

    if (profileRes.ok) {
     const fetchedProfile = (await safeJson(profileRes)) || {};
     const cachedMatch = getCachedProfiles().find(
      (item) => item?.policy_number === fetchedProfile?.policy_number
     );

     activeProfile = normalizeProfileName({
...(cachedMatch || {}),
...fetchedProfile,

 business_name:
  fetchedProfile?.business_name ||
  fetchedProfile?.insured ||
  fetchedProfile?.named_insured ||
  fetchedProfile?.account_name ||
  cachedMatch?.business_name ||
  cachedMatch?.insured ||
  cachedMatch?.named_insured ||
  cachedMatch?.account_name ||
  "",

 insured:
  fetchedProfile?.insured ||
  fetchedProfile?.business_name ||
  fetchedProfile?.named_insured ||
  fetchedProfile?.account_name ||
  cachedMatch?.insured ||
  cachedMatch?.business_name ||
  cachedMatch?.named_insured ||
  cachedMatch?.account_name ||
  "",

 policies:
  fetchedProfile?.policies ||
  cachedMatch?.policies ||
  profile?.policies ||
  [],
 validation:
  fetchedProfile?.validation ||
  cachedMatch?.validation ||
  profile?.validation ||
  {},
});

     setBlankWorkspaceMode(false);
     setProfile(activeProfile || {});
     activeProfileRef.current = activeProfile || {};
if (activeProfile?.policy_number) {
 updateProfileList([activeProfile]);
}

    } else {
     const cachedProfiles = getCachedProfiles();
     if (cachedProfiles.length > 0 && !activeProfile?.policy_number) {
      activeProfile = cachedProfiles[0];
      setBlankWorkspaceMode(false);
      setProfile(cachedProfiles[0]);
     }
    }
   }

   const policyNumber =
    requestedPolicyNumber ||
    activeProfile?.policy_number ||
    profile?.policy_number ||
    "";

   const hasPolicy = policyNumber && policyNumber !== "Policy Not Set";

   if (hasPolicy) {
    setCachedSelectedPolicy(policyNumber);
   }

// LOSSQ_FIX_MISSING_HASPOLICY_IF_V1
   if (hasPolicy) {
   /*
    Always fetch all organization claims here.
    The dashboard filters locally through visibleClaims so account policies
    like SA-ACCT-580219 can count child-policy claims such as SA-AUTO,
    SA-GL, SA-CARGO, and SA-WC correctly.
   */
   // LOSSQ_ACCOUNT_AWARE_CLAIMS_RELOAD_V1
   // Include account/customer keys in the server request.
   // Without this, upload can show 19 claims from cache, but refresh/login only reloads child policy claims.
   // LOSSQ_SELECTED_PROFILE_ONLY_CLAIM_RELOAD_V1
   // Use the active loaded profile only. Do not merge old profile/ref/cached policy lists.
   const selectedClaimsProfile: any = activeProfile || {};
   // LOSSQ_FRONTEND_CLAIMS_POLICY_NUMBERS_ONLY_V1
  // Account/customer numbers stay in Account Snapshot only.
  // They must not be sent to /claims as policy_numbers.
  const claimReloadKeys: string[] = lossqPolicyFilterKeysOnly(
    policyNumber,
    requestedPolicyNumber,
    selectedClaimsProfile?.policy_number,
    selectedClaimsProfile?.main_policy,
    selectedClaimsProfile?.main_policy_number,
    selectedClaimsProfile?.policy_numbers,
   ...(selectedClaimsProfile?.policies || []).map((p: any) => p?.policy_number)
   );

   const uniqueClaimReloadKeys: string[] = Array.from(new Set<string>(claimReloadKeys));
   const policySet = new Set<string>(uniqueClaimReloadKeys);

   // LOSSQ_RESTORE_SELECTED_PROFILE_SERVER_CLAIMS_FETCH_V1
   const claimsUrl =
    uniqueClaimReloadKeys.length > 0
     ? `${API}/claims/?policy_numbers=${encodeURIComponent(uniqueClaimReloadKeys.join(","))}`
     : `${API}/claims/`;

   const claimsResponse = await lossqFetchWithTimeout(claimsUrl, {
    headers: {
     Authorization: `Bearer ${getToken() || ""}`,
    },
   }, 8000);

   const serverClaims: any[] = claimsResponse.ok ? await claimsResponse.json() : [];

   // LOSSQ_TRUST_BACKEND_CLAIMS_RESPONSE_V1
   // The backend /claims endpoint already filters by the selected account/policy keys.
   // Do not re-filter locally with claimMatchesPolicySet because it can drop valid child-policy
   // rows such as FPS-CARGO-2025-8804 after parser cleanup.
   const serverMatches = serverClaims;

    // LOSSQ_BACKEND_ONLY_LOAD_DASHBOARD_CLAIMS_V1
    // Backend /claims is the only source of truth for Claims Analysis rows.
    // Do not fall back to current upload cache or last upload cache because those can carry stale policy/line values.
    if (myVersion === loadVersionRef.current) {
     const cleanedServerClaims = lossqSafeDashboardClaimsFromBackend(
    serverMatches,
    "load-dashboard-claims-api"
   );
     // LOSSQ_FRONTEND_CLAIMS_STATE_DEBUG_V1
     console.log("LOSSQ_FRONTEND_CLAIMS_STATE_DEBUG", {
      claimsUrl,
      serverClaimsCount: Array.isArray(serverClaims) ? serverClaims.length : 0,
      cleanedServerClaimsCount: Array.isArray(cleanedServerClaims) ? cleanedServerClaims.length : 0,
      sample: Array.isArray(cleanedServerClaims) ? cleanedServerClaims.slice(0, 3) : [],
     });
     setClaims(cleanedServerClaims);
    }
   } else {
    if (myVersion === loadVersionRef.current) {
     setBlankWorkspaceMode(true);
     activeProfileRef.current = {};
     setProfile({});
     setClaims(lossqFilterRealClaims([]));
     resetProfileAnalyticsState({
      setSummary,
      setDecision,
      setCarrierAppetite,
      setSubmissionReadiness,
      setCarrierMatch,
      setPremiumForecast,
      setSubmissionBuilder,
      setTimeline,
      setSelectedClaim: setSelectedClaimDetail,
      setLazyLoadedTools,
      setLazyToolLoading,
     });
     clearCachedSelectedPolicy();
     clearCachedCurrentUpload();
    }
   }

   // LOSSQ_TRUE_LAZY_LOADING_V1
   // Heavy underwriting/renewal/submission/timeline tools are now lazy-loaded
   // only when their tab is opened. Initial dashboard load stays limited to
   // profile + claims + overview.

  } catch {
   console.log("CATCH BLOCK HIT:", arguments[0] || "unknown error");
   setDashboardError("Dashboard could not load. Confirm backend is running.");
   if (myVersion === loadVersionRef.current) setClaims(lossqFilterRealClaims([]));
   setSummary({});
   setDecision({});
   setCarrierAppetite({});
   setSubmissionReadiness({});
   setCarrierMatch({});
   setTimeline({});
  } finally {
   setDashboardLoading(false);
  }
 }

 async function loadLazyToolData(toolKey: ToolKey) {
  if (!canUseTool(toolKey)) {
   setMessage(getLockedFeatureMessage(toolKey));
   console.log("Lazy tool blocked by package gate:", toolKey);
   return;
  }

  const heavyTools: ToolKey[] = [
   "summary",
   "memo",
   "renewal-risk",
   "decision",
   "carrier-appetite",
   "submission-readiness",
   "carrier-match",
   "premium-forecast",
   "submission-builder",
   "charts",
  ];

  if (!heavyTools.includes(toolKey)) return;
  if (lazyLoadedTools[toolKey] || lazyToolLoading[toolKey]) return;

  const selectedPolicy =
   normalizePolicyNumber(
    getCachedSelectedPolicy() ||
     profile?.policy_number ||
     activeProfileRef.current?.policy_number ||
     safeDisplayProfile?.account_number ||
     activeProfileRef.current?.account_number ||
     ""
   );

  const hasPolicy = selectedPolicy && selectedPolicy !== "POLICY NOT SET";

  if (blankWorkspaceMode || !hasPolicy) {
   resetProfileAnalyticsState({
    setSummary,
    setDecision,
    setCarrierAppetite,
    setSubmissionReadiness,
    setCarrierMatch,
    setPremiumForecast,
    setSubmissionBuilder,
    setTimeline,
    setSelectedClaim: setSelectedClaimDetail,
    setLazyLoadedTools,
    setLazyToolLoading,
   });
   setMessage("Upload or select a loss run before generating account intelligence.");
   return;
  }

  const withPolicy = (base: string) =>
   hasPolicy ? `${base}?policy_number=${encodeURIComponent(selectedPolicy)}` : base;

  let url = "";

  if (toolKey === "summary" || toolKey === "memo" || toolKey === "renewal-risk") {
   url = withPolicy(`${API}/summary/underwriting`);
  }

  if (toolKey === "decision") {
   url = withPolicy(`${API}/renewal/decision`);
  }

  if (toolKey === "carrier-appetite") {
   url = withPolicy(`${API}/renewal/carrier-appetite`);
  }

  if (toolKey === "submission-readiness") {
   url = withPolicy(`${API}/renewal/submission-readiness`);
  }

  if (toolKey === "carrier-match") {
   url = withPolicy(`${API}/renewal/carrier-match`);
  }

  if (toolKey === "premium-forecast") {
   url = withPolicy(`${API}/renewal/premium-forecast`);
  }

  if (toolKey === "submission-builder") {
   url = hasPolicy
    ? `${API}/submission-builder/?policy_number=${encodeURIComponent(selectedPolicy)}`
    : `${API}/submission-builder/`;
  }

  if (toolKey === "charts") {
   url = withPolicy(`${API}/timeline/analytics`);
  }

  if (!url) return;

  setLazyToolLoading((prev) => ({...prev, [toolKey]: true }));

  try {
   const res = await fetch(url, { headers: authHeaders() });

   if (res.status === 401 || res.status === 403) {
    clearSession();
    router.replace("/login?expired=1");
    return;
   }

   const data = res.ok ? ((await safeJson(res)) || {}) : {};

   if (toolKey === "summary" || toolKey === "memo" || toolKey === "renewal-risk") {
    setSummary(data);
   }

   if (toolKey === "decision") {
    setDecision(data);
   }

   if (toolKey === "carrier-appetite") {
    setCarrierAppetite(data);
   }

   if (toolKey === "submission-readiness") {
    setSubmissionReadiness(data);
   }

   if (toolKey === "carrier-match") {
    setCarrierMatch(data);
   }

   if (toolKey === "premium-forecast") {
    setPremiumForecast(data);
   }

   if (toolKey === "submission-builder") {
    setSubmissionBuilder(data);
   }

   if (toolKey === "charts") {
    setTimeline(data);
   }

   setLazyLoadedTools((prev) => ({...prev, [toolKey]: true }));
  } catch {
   // Keep the dashboard usable even if a lazy tool fails.
  } finally {
   setLazyToolLoading((prev) => ({...prev, [toolKey]: false }));
  }
 }

 useEffect(() => {
  loadLazyToolData(activeTool);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [activeTool, blankWorkspaceMode, profile?.policy_number, profile?.account_number]);

 // LOSSQ_CLEAR_STALE_EXPOSURE_AUTOFILL_MESSAGE_V1
 useEffect(() => {
  if (activeTool !== "exposure-inputs") return;

  setMessage((current) => {
   const value = String(current || "");
   if (
    value.includes("No exposure values were found on this profile yet") ||
    value.includes("Exposure values were found, but existing manual values were preserved")
   ) {
    return "";
   }
   return current;
  });
 }, [activeTool, profile?.policy_number, profile?.account_number]);

 async function selectAccount(policyNumber: string) {
  resetProfileAnalyticsState({
   setSummary,
   setDecision,
   setCarrierAppetite,
   setSubmissionReadiness,
   setCarrierMatch,
   setPremiumForecast,
   setSubmissionBuilder,
   setTimeline,
setLazyLoadedTools,
   setLazyToolLoading,
  });

  if (!policyNumber) return;

  const normalizedPolicy = normalizePolicyNumber(policyNumber);

  setCachedSelectedPolicy(normalizedPolicy);

  // Clear stale dashboard state immediately so the previous profile's claims
  // cannot remain visible while the new account is loading.
  setClaims(lossqFilterRealClaims([]));
  setSelectedClaimDetail(null);
  clearCachedSelectedClaim();
  clearCachedCurrentUpload();

  setMessage(`Loading policy ${normalizedPolicy}...`);
  setCopilotAnswer("");
  setRenewalMemo("");
  setSummary({});
  setDecision({});
  setCarrierAppetite({});
  setSubmissionReadiness({});
  setCarrierMatch({});
  setPremiumForecast({});
  setSubmissionBuilder({});
  setTimeline({});
  setLazyLoadedTools({});
  setLazyToolLoading({});

  // Pre-load the full profile from cache so policySet includes all sibling policies.
  const cachedMatch = getCachedProfiles().find(
   (p: any) =>
    normalizePolicyNumber(p?.policy_number) === normalizedPolicy ||
    normalizePolicyNumber(p?.account_number) === normalizedPolicy ||
    normalizePolicyNumber(p?.customer_number) === normalizedPolicy ||
    (p?.policies || []).some(
     (pol: any) => normalizePolicyNumber(pol?.policy_number) === normalizedPolicy
    )
  );

  if (cachedMatch) {
   activeProfileRef.current = cachedMatch;
   setProfile(cachedMatch);
  } else {
   activeProfileRef.current = {};
  }

  await loadDashboard(normalizedPolicy, true);
  setMessage(`Loaded policy ${normalizedPolicy}.`);
 }
 async function deleteProfile(profileToDelete: any) {
  const profileId = profileToDelete?.id;
  const normalizedProfileId = String(profileId || "").trim();
  const hasNumericProfileId = /^\d+$/.test(normalizedProfileId);
  const policyNumber =
  profileToDelete?.policy_number ||
  profileToDelete?.account_number ||
  profileToDelete?.customer_number ||
  "";

 const profileLabel =
  profileToDelete?.business_name ||
  profileToDelete?.insured ||
  profileToDelete?.named_insured ||
  profileToDelete?.account_name ||
  policyNumber ||
  "this profile";

 if (!hasNumericProfileId && !policyNumber) {
  setMessage("No saved profile selected to delete.");
  return;
 }

 const confirmed = confirm(`Delete ${profileLabel}?`);
 if (!confirmed) return;

 const removeProfileLocally = () => {
  setProfiles((prev) => {
   const next = prev.filter((p) => {
    if (profileId && p?.id === profileId) return false;

    const existingPolicy =
     p?.policy_number ||
     p?.account_number ||
     p?.customer_number ||
     "";

    if (!profileId && policyNumber && existingPolicy === policyNumber) return false;
    return true;
   });

   setCachedProfiles(next);
   return next;
  });

  resetActiveWorkspace();
  setActiveTool("profiles");
 };

 // Do not clear local/profile state until backend confirms delete.
 // Clearing browser traces first can remove the tab auth token and cause logout.
 setMessage(`Deleting ${profileLabel}...`);

 try {
  // LOSSQ_DELETE_PROFILE_ID_THEN_KEY_FALLBACK_V1
  // Try stale/saved profile id first, then fall back to main policy, child policies,
  // account number, and customer number before showing a 404.
  const deleteKeys = Array.from(
   new Set(
    [
     policyNumber,
     profileToDelete?.policy_number,
    ...(Array.isArray(profileToDelete?.policies)
      ? profileToDelete.policies.map((p: any) => p?.policy_number)
      : []),
     profileToDelete?.account_number,
     profileToDelete?.customer_number,
    ]
    .map((item: any) => String(item || "").trim())
    .filter(Boolean)
   )
  );

  const deleteUrls = [
  ...(hasNumericProfileId
     ? [`${API}/account-profile/id/${encodeURIComponent(normalizedProfileId)}?delete_claims=true`]
     : []),
  ...deleteKeys.map(
    (key) =>
     `${API}/account-profile/?policy_number=${encodeURIComponent(key)}&delete_claims=true`
   ),
  ];

  let res: Response | null = null;
  let lastStatus = 0;
  let usedDeleteUrl = "";

  for (const candidateUrl of deleteUrls) {
   usedDeleteUrl = candidateUrl;

   res = await fetch(candidateUrl, {
    method: "DELETE",
    headers: authHeaders(),
   });

   lastStatus = res.status;

   if (res.status === 401 || res.status === 403) {
    clearSession();
    router.replace("/login?expired=1");
    return;
   }

   if (res.ok) {
    break;
   }

   if (res.status !== 404 && res.status !== 422) {
    break;
   }
  }

  console.log("LOSSQ_DELETE_PROFILE_RESULT_DEBUG", {
   profileLabel,
   profileId,
   deleteKeys,
   usedDeleteUrl,
   lastStatus,
   ok: Boolean(res?.ok),
  });

  // LOSSQ_DELETE_PROFILE_404_ALREADY_DELETED_SUCCESS_V1
  // If every delete key ends with 404, treat it as already deleted.
  // This prevents a false error when backend deletion succeeded under an earlier key
  // or the profile was already removed by the time the final retry ran.
  if (!res || !res.ok) {
   if (lastStatus === 404) {
    console.log("LOSSQ_DELETE_PROFILE_ALREADY_DELETED_SUCCESS", {
     profileLabel,
     profileId,
     deleteKeys,
     lastStatus,
    });
   } else {
    setMessage(`Could not delete ${profileLabel}. Backend response: ${lastStatus || "unavailable"}`);
    return;
   }
  }

  clearDeletedProfileBrowserTraces(profileToDelete);
  clearCachedCurrentUpload();
  clearCachedSelectedClaim();
  clearCachedLastUploadReview();
  removeProfileLocally();
  resetActiveWorkspace();
  setActiveTool("profiles");
  await loadProfileList();
  setMessage(`Deleted ${profileLabel}. All related local upload traces were cleared.`);
 } catch {
  setMessage(`Could not delete ${profileLabel}. Backend delete unavailable.`);
 }
}


async function saveProfile() {
 const payload = {
  id: profile?.id || null,
  business_name: profile?.business_name || "",
  carrier_name: profile?.carrier_name || "",
  writing_carrier: profile?.writing_carrier || profile?.carrier_name || "",
  agency_name: profile?.agency_name || "",
  account_number: lossqCleanAccountNumber(profile?.account_number),
  customer_number: lossqCleanAccountNumber(profile?.customer_number || profile?.account_number),
  producer_number: profile?.producer_number || "",
  policy_number: profile?.policy_number || "",
  effective_date: profile?.effective_date || "",
  expiration_date: profile?.expiration_date || "",
  evaluation_date: getBestEvaluationDate(profile) || "",
  policies: Array.isArray(profile?.policies) ? profile.policies : [],
  validation: profile?.validation || {},
  raw_text_preview: profile?.raw_text_preview || "",
 };

 const saveKey =
  payload.account_number ||
  payload.customer_number ||
  payload.policy_number;

 if (!saveKey) {
  setMessage("Account number or policy number is required before saving.");
  return;
 }

 try {
  setMessage("Saving account profile...");

  const res = await fetch(`${API}/account-profile/`, {
   method: "PUT",
   headers: {
    "Content-Type": "application/json",
   ...authHeaders(),
   },
   body: JSON.stringify(payload),
  });

  if (res.status === 401 || res.status === 403) {
   clearSession();
   router.replace("/login?expired=1");
   return;
  }

  if (!res.ok) {
   updateProfileList([payload]);
   setMessage("Saved profile locally. Backend save failed.");
   return;
  }

  const savedData = await safeJson(res);
  const savedProfile = savedData?.id ? savedData : payload;

  setProfile(savedProfile);
  updateProfileList([savedProfile]);

  const selectedPolicy =
   savedProfile?.policy_number ||
   savedProfile?.account_number ||
   savedProfile?.customer_number ||
   "";

  if (selectedPolicy) {
   setCachedSelectedPolicy(selectedPolicy);
   await loadDashboard(selectedPolicy);
  }

  setMessage("Account profile saved.");
 } catch {
  updateProfileList([payload]);
  setMessage("Saved profile locally. Backend save unavailable.");
 }
}

 async function lookupPolicy() {
  if (!profile.policy_number) {
   setMessage("Enter a policy number first.");
   return;
  }

  try {
   const res = await fetch(
    `${API}/account-profile/policy/${encodeURIComponent(profile.policy_number)}`,
    { headers: authHeaders() }
   );

   if (res.status === 401 || res.status === 403) {
    clearSession();
    router.replace("/login?expired=1");
    return;
   }

   if (!res.ok) {
    const cachedMatch = getCachedProfiles().find(
     (item) => item?.policy_number === profile.policy_number
    );

    if (cachedMatch) {
     setProfile(cachedMatch);
     setCopilotAnswer("");
     await loadDashboard(cachedMatch.policy_number);
     setMessage("Account profile loaded from saved workspace.");
     return;
    }

    setMessage("No account found for that policy number.");
    return;
   }

   const data = await safeJson(res);
   setProfile(data || {});
   if (data?.policy_number) {
    updateProfileList([data]);
   }
   setCopilotAnswer("");
   await loadDashboard(data?.policy_number);
   setMessage("Account profile loaded.");
  } catch {
   const cachedMatch = getCachedProfiles().find(
    (item) => item?.policy_number === profile.policy_number
   );

   if (cachedMatch) {
    setProfile(cachedMatch);
    setCopilotAnswer("");
    await loadDashboard(cachedMatch.policy_number);
    setMessage("Account profile loaded from saved workspace.");
    return;
   }

   setMessage("Lookup failed.");
  }
 }


// LOSSQ_AUTO_FILL_EXPOSURE_INPUTS_AFTER_UPLOAD_V1
function buildExposureInputsFromUploadedAccount(): AnyObject {
 const sourceProfile: AnyObject = {
 ...(displayProfile || {}),
 ...(profile || {}),
 };

 const derivedFromProfile = deriveExposureInputsFromPolicyRows(sourceProfile);
 const derivedFromPolicySchedule = deriveExposureInputsFromPolicyRows({
 ...(sourceProfile || {}),
  policies: policySchedule || sourceProfile?.policies || [],
 });

 const merged: AnyObject = {
 ...derivedFromProfile,
 ...derivedFromPolicySchedule,
  current_premium:
   sourceProfile?.current_premium ||
   derivedFromProfile?.current_premium ||
   derivedFromPolicySchedule?.current_premium ||
   sourceProfile?.expiring_premium ||
   derivedFromProfile?.expiring_premium ||
   derivedFromPolicySchedule?.expiring_premium ||
   "",
  expiring_premium:
   sourceProfile?.expiring_premium ||
   derivedFromProfile?.expiring_premium ||
   derivedFromPolicySchedule?.expiring_premium ||
   "",
  target_renewal_premium:
   sourceProfile?.target_renewal_premium ||
   derivedFromProfile?.target_renewal_premium ||
   derivedFromPolicySchedule?.target_renewal_premium ||
   "",
  line_of_business:
   sourceProfile?.line_of_business ||
   sourceProfile?.primary_line_of_business ||
   derivedFromProfile?.line_of_business ||
   derivedFromPolicySchedule?.line_of_business ||
   "",
  state:
   sourceProfile?.state ||
   derivedFromProfile?.state ||
   derivedFromPolicySchedule?.state ||
   "",
  class_code:
   sourceProfile?.class_code ||
   sourceProfile?.class_codes ||
   derivedFromProfile?.class_code ||
   derivedFromProfile?.class_codes ||
   derivedFromPolicySchedule?.class_code ||
   derivedFromPolicySchedule?.class_codes ||
   "",
  limits:
   sourceProfile?.limits ||
   sourceProfile?.coverage_limit ||
   derivedFromProfile?.limits ||
   derivedFromProfile?.coverage_limit ||
   derivedFromPolicySchedule?.limits ||
   derivedFromPolicySchedule?.coverage_limit ||
   "",
  deductible:
   sourceProfile?.deductible ||
   derivedFromProfile?.deductible ||
   derivedFromPolicySchedule?.deductible ||
   "",
  retention:
   sourceProfile?.retention ||
   sourceProfile?.sir ||
   derivedFromProfile?.retention ||
   derivedFromPolicySchedule?.retention ||
   "",
  payroll:
   sourceProfile?.payroll ||
   derivedFromProfile?.payroll ||
   derivedFromPolicySchedule?.payroll ||
   "",
  revenue:
   sourceProfile?.revenue ||
   sourceProfile?.sales ||
   sourceProfile?.receipts ||
   derivedFromProfile?.revenue ||
   derivedFromPolicySchedule?.revenue ||
   "",
  sales:
   sourceProfile?.sales ||
   sourceProfile?.revenue ||
   derivedFromProfile?.sales ||
   derivedFromPolicySchedule?.sales ||
   "",
  receipts:
   sourceProfile?.receipts ||
   sourceProfile?.sales ||
   sourceProfile?.revenue ||
   derivedFromProfile?.receipts ||
   derivedFromPolicySchedule?.receipts ||
   "",
  // LOSSQ_FRONTEND_LIQUOR_LOCATION_EXPOSURE_V1
  liquor_sales:
   sourceProfile?.liquor_sales ||
   sourceProfile?.liquorSales ||
   sourceProfile?.alcohol_sales ||
   sourceProfile?.exposure_inputs?.["Liquor Sales"] ||
   sourceProfile?.exposure_inputs?.["Alcohol Sales"] ||
   derivedFromProfile?.liquor_sales ||
   derivedFromProfile?.alcohol_sales ||
   derivedFromPolicySchedule?.liquor_sales ||
   "",
  employee_count:
   sourceProfile?.employee_count ||
   sourceProfile?.employeeCount ||
   derivedFromProfile?.employee_count ||
   derivedFromPolicySchedule?.employee_count ||
   "",
  vehicle_count:
   sourceProfile?.vehicle_count ||
   sourceProfile?.vehicleCount ||
   derivedFromProfile?.vehicle_count ||
   derivedFromPolicySchedule?.vehicle_count ||
   "",
  driver_count:
   sourceProfile?.driver_count ||
   sourceProfile?.driverCount ||
   derivedFromProfile?.driver_count ||
   derivedFromPolicySchedule?.driver_count ||
   "",
  property_tiv:
   sourceProfile?.property_tiv ||
   sourceProfile?.tiv ||
   derivedFromProfile?.property_tiv ||
   derivedFromPolicySchedule?.property_tiv ||
   "",
  building_value:
   sourceProfile?.building_value ||
   derivedFromProfile?.building_value ||
   derivedFromPolicySchedule?.building_value ||
   "",
  contents_value:
   sourceProfile?.contents_value ||
   derivedFromProfile?.contents_value ||
   derivedFromPolicySchedule?.contents_value ||
   "",
  square_footage:
   sourceProfile?.square_footage ||
   derivedFromProfile?.square_footage ||
   derivedFromPolicySchedule?.square_footage ||
   "",
  location_count:
   sourceProfile?.location_count ||
   sourceProfile?.locationCount ||
   sourceProfile?.locations ||
   sourceProfile?.number_of_locations ||
   sourceProfile?.exposure_inputs?.["Location Count"] ||
   sourceProfile?.exposure_inputs?.Locations ||
   derivedFromProfile?.location_count ||
   derivedFromProfile?.locations ||
   derivedFromPolicySchedule?.location_count ||
   derivedFromPolicySchedule?.locations ||
   "",
  unit_count:
   sourceProfile?.unit_count ||
   derivedFromProfile?.unit_count ||
   derivedFromPolicySchedule?.unit_count ||
   "",
  exposure_basis:
   sourceProfile?.exposure_basis ||
   derivedFromProfile?.exposure_basis ||
   derivedFromPolicySchedule?.exposure_basis ||
   "",
 };

 return Object.fromEntries(
  Object.entries(merged).filter(([, value]) => String(value || "").trim() !== "")
 );
}



// LOSSQ_FRONTEND_POLICY_LIMITS_AND_PHYSICIAN_DISPLAY_V1
function lossqExposureCleanValueV1(value: any) {
 return String(value ?? "").replace(/\s+/g, " ").trim();
}

function lossqExposureNonZeroTextV1(value: any) {
 const raw = lossqExposureCleanValueV1(value);

 if (!raw || raw === "-") return "";

 const amountText = raw.replace(/[^0-9.\-]/g, "");
 const amount = Number(amountText || 0);

 if (Number.isFinite(amount) && amount === 0 && /0/.test(amountText)) {
  return "";
 }

 return raw;
}

function lossqCleanPolicyLimitPartsV1(value: any) {
 const raw = lossqExposureCleanValueV1(value);
 if (!raw) return "";

 const parts = raw
  .split(";")
  .map((item) => item.trim())
  .filter(Boolean)
  .filter((item) => {
   const amountText = item.replace(/[^0-9.\-]/g, "");
   const amount = Number(amountText || 0);

   if (Number.isFinite(amount) && amount === 0 && /0/.test(amountText)) {
    return false;
   }

   return true;
  });

 return parts.join("; ");
}

function lossqPolicyLimitFromRowV1(row: any) {
 if (!row || typeof row !== "object") return "";

 const candidates = [
  row?.policy_limit,
  row?.policyLimit,
  row?.limit,
  row?.limits,
  row?.coverage_limit,
  row?.coverageLimit,
  row?.["Policy Limit"],
  row?.["Policy Limits"],
  row?.["Limit"],
 ];

 for (const candidate of candidates) {
  const value = lossqExposureNonZeroTextV1(candidate);
  if (value) return value;
 }

 return "";
}

function lossqPolicyLimitsDisplayValueV1(currentValue: any, displayProfile: any, profile: any, policySchedule: any[] = []) {
 // LOSSQ_FRONTEND_POLICY_LIMITS_PROFILE_FIRST_V2
 // Prefer the full extracted profile/exposure value first.
 // The policy schedule can be sanitized to one row, which was causing only D&O to show.
 const candidates = [
  displayProfile?.policy_limits,
  displayProfile?.policyLimits,
  displayProfile?.["Policy Limits"],
  displayProfile?.coverage_limit,
  displayProfile?.coverageLimit,
  displayProfile?.limits,
  displayProfile?.exposure_inputs?.policy_limits,
  displayProfile?.exposureInputs?.policy_limits,
  displayProfile?.exposure_inputs?.policyLimits,
  displayProfile?.exposureInputs?.policyLimits,
  displayProfile?.exposure_inputs?.coverage_limit,
  displayProfile?.exposureInputs?.coverage_limit,
  displayProfile?.exposure_inputs?.coverageLimit,
  displayProfile?.exposureInputs?.coverageLimit,
  displayProfile?.exposure_inputs?.["Policy Limits"],
  profile?.policy_limits,
  profile?.policyLimits,
  profile?.["Policy Limits"],
  profile?.coverage_limit,
  profile?.coverageLimit,
  profile?.limits,
  profile?.exposure_inputs?.policy_limits,
  profile?.exposureInputs?.policy_limits,
  profile?.exposure_inputs?.policyLimits,
  profile?.exposureInputs?.policyLimits,
  profile?.exposure_inputs?.coverage_limit,
  profile?.exposureInputs?.coverage_limit,
  profile?.exposure_inputs?.coverageLimit,
  profile?.exposureInputs?.coverageLimit,
  profile?.exposure_inputs?.["Policy Limits"],
  currentValue,
 ];

 for (const candidate of candidates) {
  const value = lossqCleanPolicyLimitPartsV1(candidate);
  if (value && value.includes("D&O") && value.includes("E&O")) return value;
 }

 for (const candidate of candidates) {
  const value = lossqCleanPolicyLimitPartsV1(candidate);
  if (value) return value;
 }

 const scheduleParts: string[] = [];

 if (Array.isArray(policySchedule)) {
  for (const row of policySchedule) {
   const limit = lossqPolicyLimitFromRowV1(row);
   if (!limit) continue;

   const rawCoverage = lossqExposureCleanValueV1(
    row?.coverage ||
     row?.line_of_business ||
     row?.lineOfBusiness ||
     row?.policy_type ||
     row?.policyType ||
     "Policy"
   );

   const compactCoverage = /d\s*&\s*o|directors|administrateurs/i.test(rawCoverage)
    ? "D&O"
    : /e\s*&\s*o|professional|professionnelle|erreurs|omissions/i.test(rawCoverage)
     ? "E&O"
     : rawCoverage;

   scheduleParts.push(`${compactCoverage}: ${limit}`);
  }
 }

 if (scheduleParts.length) {
  return Array.from(new Set(scheduleParts)).join("; ");
 }

 return "";
}

function lossqPhysicianCountDisplayValueV1(displayProfile: any, profile: any, policySchedule: any[] = []) {
 const candidates = [
  displayProfile?.physician_count,
  displayProfile?.physicianCount,
  displayProfile?.physicians,
  displayProfile?.physician_value,
  displayProfile?.physicianValue,
  displayProfile?.["Physician Count"],
  displayProfile?.["Physician Value"],
  displayProfile?.exposure_inputs?.physician_count,
  displayProfile?.exposureInputs?.physician_count,
  displayProfile?.exposure_inputs?.physicianCount,
  displayProfile?.exposureInputs?.physicianCount,
  displayProfile?.exposure_inputs?.physicians,
  displayProfile?.exposureInputs?.physicians,
  displayProfile?.exposure_inputs?.["Physician Count"],
  profile?.physician_count,
  profile?.physicianCount,
  profile?.physicians,
  profile?.physician_value,
  profile?.physicianValue,
  profile?.["Physician Count"],
  profile?.["Physician Value"],
  profile?.exposure_inputs?.physician_count,
  profile?.exposureInputs?.physician_count,
  profile?.exposure_inputs?.physicianCount,
  profile?.exposureInputs?.physicianCount,
  profile?.exposure_inputs?.physicians,
  profile?.exposureInputs?.physicians,
  profile?.exposure_inputs?.["Physician Count"],
 ];

 for (const candidate of candidates) {
  const value = lossqExposureNonZeroTextV1(candidate);
  if (value) return value;
 }

 if (Array.isArray(policySchedule)) {
  for (const row of policySchedule) {
   const value = lossqExposureNonZeroTextV1(
    row?.physician_count ||
     row?.physicianCount ||
     row?.physicians ||
     row?.["Physician Count"]
   );

   if (value) return value;
  }
 }

 return "";
}


// LOSSQ_EDITABLE_PROFILE_VALUE_PRESERVE_EMPTY_V1
 // LOSSQ_FRONTEND_EXPOSURE_ALIAS_RESOLVER_V2
 const editableProfileValue = (field: string) => {
  const profileObject = (profile || {}) as AnyObject;
  const displayObject = (displayProfile || {}) as AnyObject;

  const cleanValue = (value: any) => String(value ?? "").trim();

  const aliasMap: Record<string, string[]> = {
   location_count: [
    "location_count",
    "locationCount",
    "locations",
    "number_of_locations",
    "location_total",
   ],
   liquor_sales: [
    "liquor_sales",
    "liquorSales",
    "alcohol_sales",
    "alcoholSales",
    "liquor_revenue",
    "liquorRevenue",
   ],
  };

  const labelMap: Record<string, string[]> = {
   location_count: [
    "Location Count",
    "Locations",
    "Number of Locations",
   ],
   liquor_sales: [
    "Liquor Sales",
    "Alcohol Sales",
    "Beer Wine Liquor Sales",
    "Liquor Revenue",
   ],
  };

  const fromSource = (source: any, targetField: string): string => {
   if (!source || typeof source !== "object") return "";

   const aliases = aliasMap[targetField] || [targetField];
   const labels = labelMap[targetField] || [targetField];

   for (const alias of aliases) {
    const direct = cleanValue(source?.[alias]);
    if (direct) return direct;
   }

   const exposureInputs = source?.exposure_inputs || source?.exposureInputs || {};
   if (exposureInputs && typeof exposureInputs === "object") {
    for (const label of labels) {
     const value = cleanValue(exposureInputs?.[label]);
     if (value) return value;
    }

    for (const alias of aliases) {
     const value = cleanValue(exposureInputs?.[alias]);
     if (value) return value;
    }
   }

   const exposureRows = [
    ...(Array.isArray(source?.exposures) ? source.exposures : []),
    ...(Array.isArray(source?.exposure_rows) ? source.exposure_rows : []),
    ...(Array.isArray(source?.exposureRows) ? source.exposureRows : []),
   ];

   for (const row of exposureRows) {
    if (!row || typeof row !== "object") continue;

    const rowField = cleanValue(row?.field || row?.key || row?.name).toLowerCase();
    const rowLabel = cleanValue(row?.label || row?.title).toLowerCase();
    const rowValue = cleanValue(row?.value || row?.amount);

    if (!rowValue) continue;

    if (aliases.some((alias) => alias.toLowerCase() === rowField)) return rowValue;
    if (labels.some((label) => label.toLowerCase() === rowLabel)) return rowValue;
   }

   return "";
  };

  if (["location_count", "liquor_sales"].includes(field)) {
   const profileValue = fromSource(profileObject, field);
   if (profileValue) return profileValue;

   const displayValue = fromSource(displayObject, field);
   if (displayValue) return displayValue;
  }

  if (Object.prototype.hasOwnProperty.call(profileObject, field)) {
   return String(profileObject[field] ?? "");
  }

  return String(displayObject[field] ?? "");
 };

 // LOSSQ_POLICY_LIMITS_EXPOSURE_BASIS_BLOCK_V2
 const safePolicyLimitsValue = () => {
  const coverageLimit = editableProfileValue("coverage_limit");
  if (coverageLimit) return coverageLimit;

  const rawLimits = editableProfileValue("limits");
  const lowerLimits = rawLimits.toLowerCase();

  const looksLikeExposureBasis =
   lowerLimits.includes("payroll") ||
   lowerLimits.includes("revenue") ||
   lowerLimits.includes("employees") ||
   lowerLimits.includes("vehicles") ||
   lowerLimits.includes("drivers") ||
   lowerLimits.includes("umbrella") ||
   lowerLimits.includes("exposure basis") ||
   lowerLimits.includes("gl limit");

  if (looksLikeExposureBasis) {
   return "";
  }

  return rawLimits;
 };

function exposureInputWithReset(field: string, label: string, fallback?: any) {
 const sourceValues = extractedExposureValues(displayProfile?.validation);
 const alias = exposureFieldAliases[field];
 const overrides = displayProfile?.validation?.exposure_overrides;
 const updates = profile?.exposure_override_updates || {};
 const hasUpdate = Object.prototype.hasOwnProperty.call(updates, field);
 const hasOverride = hasUpdate ? updates[field] !== null : Object.prototype.hasOwnProperty.call(overrides || {}, field);
 const value = hasUpdate
  ? updates[field] ?? sourceValues[field] ?? ""
  : hasOverride
   ? overrides[field]
   : sourceValues[field] ?? (displayProfile?.[field] || fallback ||
      (alias && editableProfileValue(alias)) || deriveExposureInputsFromPolicyRows(profile)?.[field] || "");

 function edit(nextValue: string | null) {
  const effective = nextValue ?? sourceValues[field] ?? "";
  setProfile((previous: AnyObject) => ({
   ...previous,
   [field]: effective,
   ...(alias ? { [alias]: effective } : {}),
   exposure_override_updates: { ...previous?.exposure_override_updates, [field]: nextValue },
  }));
 }

 return (
  <div>
   <Input label={label} value={String(value)} onChange={edit} />
   {hasOverride && Object.prototype.hasOwnProperty.call(sourceValues, field) && (
    <button type="button" className="mt-2 text-sm text-blue-200 underline" onClick={() => edit(null)}>
     {sourceValues[field] ? `Reset ${label} to uploaded value` : `Clear ${label} override`}
    </button>
   )}
  </div>
 );
}

function autoFillExposureInputsFromUpload() {
 // LOSSQ_EXPOSURE_AUTOFILL_HANDLER_FORCE_UI_UPDATE_V2
 const selectedPolicyForExposure = String(
  profile?.policy_number ||
   safeDisplayProfile?.account_number ||
   displayProfile?.policy_number ||
   displayProfile?.account_number ||
   ""
 ).trim();

 let cachedUpload: any = {};
 try {
  const rawCached = typeof window !== "undefined"
   ? localStorage.getItem(CURRENT_UPLOAD_CACHE_KEY)
   : "";
  cachedUpload = rawCached ? JSON.parse(rawCached) : {};
 } catch {
  cachedUpload = {};
 }

 const sourceProfile: AnyObject = {
 ...(displayProfile || {}),
 ...(profile || {}),
  cached_upload: cachedUpload,
  cached_claims: Array.isArray(cachedUpload) ? cachedUpload : cachedUpload?.claims || cachedUpload?.rows || [],
 };

 const extractedFromCurrentProfile = deriveExposureInputsFromPolicyRows(sourceProfile);
 const extractedFromDisplayProfile = deriveExposureInputsFromPolicyRows(displayProfile || {});
 const extractedFromProfile = deriveExposureInputsFromPolicyRows(profile || {});
 const extractedFromCachedUpload = deriveExposureInputsFromPolicyRows(cachedUpload || {});

 let extracted: AnyObject = {
 ...(typeof buildExposureInputsFromUploadedAccount === "function"
   ? buildExposureInputsFromUploadedAccount()
   : {}),
 ...(extractedFromCachedUpload || {}),
 ...(extractedFromDisplayProfile || {}),
 ...(extractedFromProfile || {}),
 ...(extractedFromCurrentProfile || {}),
 };

 // LOSSQ_EXPOSURE_LINE_OF_BUSINESS_MANUAL_ONLY_V1
 // Do not auto-fill underwriting classification fields from detected claim/policy lines.
 // These must remain manually editable so fallback values like GL/General Liability do not reappear.
 delete extracted.line_of_business;
 delete extracted.primary_line_of_business;
 delete extracted.class_code;
 delete extracted.class_codes;
 delete extracted.state;

 extracted = Object.fromEntries(
  Object.entries(extracted).filter(([, value]) => String(value || "").trim() !== "")
 );

 if (Object.keys(extracted).length === 0) {
  setMessage(
   Object.values(extractedExposureValues(sourceProfile.validation)).some(Boolean)
    ? "The uploaded exposure values are already available. Use a field's reset button to restore its uploaded value."
    : "No exposure values were found on this profile yet. Re-upload a loss run with labeled exposure fields, or enter the fields manually and click Save Exposure Inputs."
  );
  return;
 }

 let filledCount = 0;

 setProfile((prev: AnyObject) => {
  const next: AnyObject = {
  ...(prev || {}),
   policy_number:
    prev?.policy_number ||
    sourceProfile?.policy_number ||
    selectedPolicyForExposure ||
    "",
   // LOSSQ_EXPOSURE_ACCOUNT_FIELDS_ARE_NOT_POLICY_FIELDS_V2
   account_number: lossqCleanAccountNumber(prev?.account_number || sourceProfile?.account_number),
   customer_number: lossqCleanAccountNumber(
    prev?.customer_number || sourceProfile?.customer_number || sourceProfile?.account_number
   ),
  };

  Object.entries(extracted).forEach(([key, value]) => {
   if (isManagedExposureField(key, next.validation, next.exposure_override_updates)) return;
   const clean = String(value || "").trim();
   if (!clean) return;

   if (!String(next[key] || "").trim()) {
    next[key] = clean;
    filledCount += 1;
   }
  });

  return next;
 });

 if (filledCount > 0) {
  setMessage(`Exposure Inputs auto-filled ${filledCount} field(s). Review and click Save Exposure Inputs.`);
 } else {
  setMessage(
   "No additional fields were filled. Use a field's reset button to restore its uploaded value."
  );
 }
}


async function saveExposureInputs() {
  // LOSSQ_EXPOSURE_INPUTS_BACKEND_SAVE_V1
  const selectedPolicy =
   profile?.policy_number ||
   safeDisplayProfile?.account_number ||
   safeDisplayProfile?.customer_number ||
   getCachedSelectedPolicy();

  const extractedExposure = deriveExposureInputsFromPolicyRows(profile);

  const autoExposureOnlyForBlankFields = Object.fromEntries(
   Object.entries(extractedExposure || {}).filter(([key, value]) => {
    return !isManagedExposureField(key, profile?.validation, profile?.exposure_override_updates) &&
     String(value || "").trim() && !String(profile?.[key] || "").trim();
   })
  );

  const nextProfile = {
  ...profile,
  ...autoExposureOnlyForBlankFields,
   policy_number: profile?.policy_number || selectedPolicy || "",
   // LOSSQ_SAVE_EXPOSURE_ACCOUNT_FIELDS_ARE_NOT_POLICY_FIELDS_V2
   account_number: lossqCleanAccountNumber(safeDisplayProfile?.account_number),
   customer_number: lossqCleanAccountNumber(
    safeDisplayProfile?.customer_number || safeDisplayProfile?.account_number
   ),
  };

  if (
   !nextProfile.policy_number &&
   !nextProfile.account_number &&
   !nextProfile.customer_number
  ) {
   setMessage("Select or upload an account before saving exposure inputs.");
   return;
  }

  setProfile(nextProfile);
  updateProfileList([nextProfile]);

  if (selectedPolicy) {
   setCachedSelectedPolicy(selectedPolicy);
  }

  try {
   setMessage("Saving manual exposure inputs...");

   const res = await fetch(`${API}/account-profile/`, {
    method: "PUT",
    headers: {
    ...authHeaders(),
     "Content-Type": "application/json",
    },
    body: JSON.stringify(nextProfile),
   });

   if (res.status === 401 || res.status === 403) {
    clearSession();
    router.replace("/login?expired=1");
    return;
   }

   if (!res.ok) {
    const errorData = await safeJson(res);
    throw new Error(errorData?.detail || "Backend exposure save failed.");
   }

   const savedData = await safeJson(res);
   const savedProfile =
    savedData && typeof savedData === "object"
     ? {
      ...nextProfile,
      ...savedData,
      }
     : nextProfile;

   const persistedProfile = { ...savedProfile, exposure_override_updates: undefined };
   setProfile(persistedProfile);
   updateProfileList([persistedProfile]);

   const savedPolicy =
    savedProfile?.policy_number ||
    savedProfile?.account_number ||
    savedProfile?.customer_number ||
    selectedPolicy;

   if (savedPolicy) {
    setCachedSelectedPolicy(savedPolicy);
   }

   changeActiveTool("exposure-inputs");
   setMessage("Exposure inputs saved to this account profile. They will remain after refresh and login.");
  } catch (error: any) {
   updateProfileList([nextProfile]);
   setMessage(
    error?.message ||
     "Exposure inputs saved locally, but backend save failed."
   );
  }
 }

 async function uploadFiles() {

  // LOSSQ_CLEAR_STALE_CLAIM_CACHE_ON_UPLOAD_V1
  try {
   setClaims(lossqFilterRealClaims([]));
   setSelectedClaimDetail(null);
   setCachedCurrentUpload({});

   if (typeof window !== "undefined") {
    Object.keys(localStorage)
    .filter((key) =>
      key.toLowerCase().includes("lossq") &&
      (
       key.toLowerCase().includes("claim") ||
       key.toLowerCase().includes("upload") ||
       key.toLowerCase().includes("policy") ||
       key.toLowerCase().includes("dashboard")
      )
     )
    .forEach((key) => localStorage.removeItem(key));

    Object.keys(sessionStorage)
    .filter((key) =>
      key.toLowerCase().includes("lossq") &&
      (
       key.toLowerCase().includes("claim") ||
       key.toLowerCase().includes("upload") ||
       key.toLowerCase().includes("policy") ||
       key.toLowerCase().includes("dashboard")
      )
     )
    .forEach((key) => sessionStorage.removeItem(key));
   }
  } catch (cacheClearError) {
   console.warn("LossQ stale upload cache cleanup skipped", cacheClearError);
  }

if (isUploading) return;
 const selectedFiles = files ? Array.from(files) : [];
 if (selectedFiles.length === 0) {
  setMessage("Please select one or more PDF, Excel, or CSV files first.");
  return;
 }
 try {
  // LOSSQ_UPLOAD_PROFILE_ISOLATION_V1
  // Prevent old profile/policy rows from bleeding into a newly uploaded account.
  clearCachedCurrentUpload();
  clearCachedSelectedClaim();
  localStorage.removeItem("lossq_last_upload_review");

  setIsUploading(true);
  clearCachedLastUploadReview();
  clearCachedCurrentUpload();
  setMessage("Upload successful.");

   const uploadResults: any[] = [];

  /*
   IMPORTANT:
   Universal OCR + Document Intelligence V2 currently accepts one file at a time.
   For multiple files, we upload each file through /upload/loss-run separately.
   Do not force the old selected policy number into a new upload.
   The parser should decide the account number, policy schedule, and claim policies.
  */

  for (const file of selectedFiles) {
   const formData = new FormData();
   formData.append("file", file);

   const res = await fetch(`${API}/upload/loss-run`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
   });

   const data = await safeJson(res);
   // LOSSQ_FRONTEND_UPLOAD_ROOT_CAUSE_DEBUG_V1
   console.log("LOSSQ_FRONTEND_UPLOAD_RESPONSE_DEBUG", {
    status: res.status,
    ok: res.ok,
    data,
   });

   if (res.status === 401 || res.status === 403) {
    clearSession();
    router.replace("/login?expired=1");
    return;
   }

   if (!res.ok) {
    setMessage(lossqCleanUploadErrorMessage(res?.status));
    return;
   }

   uploadResults.push(data);
  }

  const primaryData = uploadResults[uploadResults.length - 1] || {};
  const primarySavedProfile = primaryData.profile_auto_populated
   ? primaryData.profile || primaryData.account_profile
   : null;
  const savedUploadPolicy = chooseSafePolicyNumber(primarySavedProfile?.policy_number);
  const verifiedUpload = primaryData?.validation?.structured_reconciled === true;
  // A verified account is authoritative. Do not merge other selected accounts into it.
  const displayUploadResults = verifiedUpload ? [primaryData] : uploadResults;

  const allUploadProfiles = displayUploadResults
  .map((item) => item?.profile || item?.account_profile || item?.accountProfile || {})
  .filter((item) => item && typeof item === "object");

  const mergedUploadProfile = allUploadProfiles.reduce((acc: any, item: any) => {
   Object.entries(item || {}).forEach(([key, value]) => {
    if (
     value !== "" &&
     value !== null &&
     value !== undefined &&
     !(Array.isArray(value) && value.length === 0)
    ) {
     if (key === "policies") {
      acc.policies = [
      ...(Array.isArray(acc.policies) ? acc.policies : []),
      ...(Array.isArray(value) ? value : []),
      ];
     } else if (!acc[key] || isBadPolicyNumberValue(acc[key])) {
      acc[key] = value;
     }
    }
   });

   return acc;
  }, {});

  const mergedAccountKey = chooseSafePolicyNumber(
   mergedUploadProfile?.account_number,
   mergedUploadProfile?.customer_number,
   primaryData?.account_number,
   primaryData?.customer_number,
   primaryData?.account_safeDisplayProfile?.account_number,
   primaryData?.account_safeDisplayProfile?.customer_number,
   primaryData?.safeDisplayProfile?.account_number,
   primaryData?.safeDisplayProfile?.customer_number
  );

  const universalUploadPolicyDates = getUniversalUploadPolicyDates(
   uploadResults,
   primaryData,
   mergedUploadProfile,
   allUploadProfiles
  );

  const primaryProfile = {
  ...mergedUploadProfile,
  ...primarySavedProfile,
   // LOSSQ_PRIMARY_PROFILE_ACCOUNT_FIELDS_ARE_NOT_POLICY_FIELDS_V2
   account_number: lossqCleanAccountNumber(primarySavedProfile?.account_number ?? mergedUploadProfile?.account_number),
   customer_number: lossqCleanAccountNumber(
    primarySavedProfile
     ? primarySavedProfile.customer_number || primarySavedProfile.account_number
     : mergedUploadProfile?.customer_number || mergedUploadProfile?.account_number
   ),
   policy_number: savedUploadPolicy || (verifiedUpload
    ? mergedUploadProfile?.policy_number
    : mergedAccountKey || chooseSafePolicyNumber(mergedUploadProfile?.policy_number)),

   effective_date:
    mergedUploadProfile?.effective_date ||
    mergedUploadProfile?.policy_effective_date ||
    primaryData?.effective_date ||
    primaryData?.policy_effective_date ||
    primaryData?.account_profile?.effective_date ||
    primaryData?.profile?.effective_date ||
    universalUploadPolicyDates.effective_date ||
    "",

   policy_effective_date:
    mergedUploadProfile?.policy_effective_date ||
    mergedUploadProfile?.effective_date ||
    universalUploadPolicyDates.effective_date ||
    "",

   expiration_date:
    mergedUploadProfile?.expiration_date ||
    mergedUploadProfile?.policy_expiration_date ||
    primaryData?.expiration_date ||
    primaryData?.policy_expiration_date ||
    primaryData?.account_profile?.expiration_date ||
    primaryData?.profile?.expiration_date ||
    universalUploadPolicyDates.expiration_date ||
    "",

   policy_expiration_date:
    mergedUploadProfile?.policy_expiration_date ||
    mergedUploadProfile?.expiration_date ||
    universalUploadPolicyDates.expiration_date ||
    "",

   valuation_date:
    mergedUploadProfile?.valuation_date ||
    mergedUploadProfile?.loss_run_valuation_date ||
    primaryData?.valuation_date ||
    primaryData?.loss_run_valuation_date ||
    primaryData?.evaluation_date ||
    primaryData?.account_profile?.valuation_date ||
    primaryData?.profile?.valuation_date ||
    universalUploadPolicyDates.valuation_date ||
    "",

   loss_run_valuation_date:
    mergedUploadProfile?.loss_run_valuation_date ||
    mergedUploadProfile?.valuation_date ||
    universalUploadPolicyDates.valuation_date ||
    "",

   evaluation_date:
    mergedUploadProfile?.evaluation_date ||
    mergedUploadProfile?.valuation_date ||
    universalUploadPolicyDates.valuation_date ||
    "",
  };
  const uploadedFileNames = selectedFiles.map((file) => file.name).join(", ");

  const combinedClaims = displayUploadResults.flatMap((item) =>
   firstNonEmptyArray(
    item?.saved_claim_rows,
    item?.claims,
    item?.parsed_claims,
    item?.claim_rows,
    item?.normalized_claims
   )
  );

  const combinedPolicies = displayUploadResults.flatMap((item) =>
   firstNonEmptyArray(
    item?.policies,
    item?.profile?.policies,
    item?.account_profile?.policies
   )
  );

  const totalSavedClaims = uploadResults.reduce(
   (sum, item) => sum + Number(item?.saved_claims || item?.claim_count || 0),
   0
  );

  if (typeof window !== "undefined") {
   localStorage.setItem(
    "lossq_last_upload_review",
    JSON.stringify({
     uploaded_at: new Date().toISOString(),
     uploaded_files: uploadResults.flatMap((item) => item?.uploaded_files || []).length
      ? uploadResults.flatMap((item) => item?.uploaded_files || [])
      : selectedFiles.map((file) => file.name),
     profile: {
     ...(primaryProfile || {}),
     ...((allUploadProfiles || []).reduce((acc: any, item: any) => ({...acc,...(item || {}) }), {})),
     },
     policies: verifiedUpload ? combinedPolicies : lossqForceDatesOntoPolicyRows(combinedPolicies, {
      effective_date:
       mergedUploadProfile?.effective_date ||
       mergedUploadProfile?.policy_effective_date ||
       universalUploadPolicyDates.effective_date ||
       "",
      policy_effective_date:
       mergedUploadProfile?.policy_effective_date ||
       mergedUploadProfile?.effective_date ||
       universalUploadPolicyDates.effective_date ||
       "",
      expiration_date:
       mergedUploadProfile?.expiration_date ||
       mergedUploadProfile?.policy_expiration_date ||
       universalUploadPolicyDates.expiration_date ||
       "",
      policy_expiration_date:
       mergedUploadProfile?.policy_expiration_date ||
       mergedUploadProfile?.expiration_date ||
       universalUploadPolicyDates.expiration_date ||
       "",
      valuation_date:
       mergedUploadProfile?.valuation_date ||
       mergedUploadProfile?.evaluation_date ||
       mergedUploadProfile?.loss_run_valuation_date ||
       universalUploadPolicyDates.valuation_date ||
       "",
      evaluation_date:
       mergedUploadProfile?.evaluation_date ||
       mergedUploadProfile?.valuation_date ||
       universalUploadPolicyDates.valuation_date ||
       "",
     }),
     // LOSSQ_BACKEND_TRUTH_CLAIM_ROWS_V2
     // Do not cache upload response claim rows. Backend /claims is authoritative.
     claims: [],
     saved_claim_rows: [],
     validation: primaryData?.validation || primaryProfile?.validation || {},
     saved_claims: totalSavedClaims,
     raw_response: uploadResults.length === 1 ? primaryData : uploadResults,
    })
   );
  }

  setMessage("Upload successful.");

  window.setTimeout(() => {
   setMessage("Upload successful.");
  }, 5000);

  if (primaryProfile && Object.keys(primaryProfile).length > 0) {
   const claimPolicyNumbers = Array.from(
    new Set(
     combinedClaims
     .map((claim: any) => claim?.policy_number || claim?.policyNumber || claim?.policy_no)
     .map((item: any) => normalizePolicyNumber(item))
     .filter(Boolean)
    )
   );

   const uploadDateSource = getUniversalUploadPolicyDates(
    uploadResults,
    primaryData,
    primaryProfile,
    allUploadProfiles,
    combinedClaims
   );

   const fallbackPolicies = claimPolicyNumbers.map((policyNumber) => ({
    policy_type: "Uploaded Loss Run",
    policy_number: policyNumber,
    carrier: primaryProfile?.carrier_name || primaryProfile?.writing_carrier || "",
    effective_date:
     primaryProfile?.effective_date ||
     primaryProfile?.policy_effective_date ||
     uploadDateSource.effective_date ||
     "",
    policy_effective_date:
     primaryProfile?.policy_effective_date ||
     primaryProfile?.effective_date ||
     uploadDateSource.effective_date ||
     "",
    expiration_date:
     primaryProfile?.expiration_date ||
     primaryProfile?.policy_expiration_date ||
     uploadDateSource.expiration_date ||
     "",
    policy_expiration_date:
     primaryProfile?.policy_expiration_date ||
     primaryProfile?.expiration_date ||
     uploadDateSource.expiration_date ||
     "",
    valuation_date:
     primaryProfile?.valuation_date ||
     primaryProfile?.evaluation_date ||
     primaryProfile?.loss_run_valuation_date ||
     uploadDateSource.valuation_date ||
     "",
    evaluation_date:
     primaryProfile?.evaluation_date ||
     primaryProfile?.valuation_date ||
     uploadDateSource.valuation_date ||
     "",
   }));

   const uploadRawText =
   primaryData?.raw_text_preview ||
   primaryData?.raw_text ||
   primaryData?.text ||
   primaryProfile?.raw_text_preview ||
   primaryProfile?.raw_text ||
   "";

  const extractedExposureInputs = verifiedUpload ? {} : extractExposureInputsFromUploadText(uploadRawText);
  const uploadValidation = primaryProfile?.validation || primaryData?.validation || {};
  for (const field of Object.keys(extractedExposureInputs)) {
   if (isManagedExposureField(field, uploadValidation)) {
    delete extractedExposureInputs[field];
   }
  }

  const cleanCarrierName = chooseCleanCarrier(
   primaryProfile?.carrier_name,
   primaryProfile?.writing_carrier,
   primaryData?.carrier_name,
   primaryData?.writing_carrier,
   primaryData?.account_profile?.carrier_name,
   primaryData?.account_profile?.writing_carrier
  );

  const uploadedProfile = {
   ...primaryProfile,
   ...extractedExposureInputs,
    carrier_name: cleanCarrierName || primaryProfile?.carrier_name || "",
    writing_carrier: cleanCarrierName || primaryProfile?.writing_carrier || primaryProfile?.carrier_name || "",

    // LOSSQ_UNIVERSAL_UPLOAD_PROFILE_DATE_ALIAS_CARRY_FORWARD_V1
    effective_date:
     primaryProfile?.effective_date ||
     primaryProfile?.policy_effective_date ||
     primaryData?.effective_date ||
     primaryData?.policy_effective_date ||
     primaryData?.account_profile?.effective_date ||
     primaryData?.profile?.effective_date ||
     "",

    expiration_date:
     primaryProfile?.expiration_date ||
     primaryProfile?.policy_expiration_date ||
     primaryData?.expiration_date ||
     primaryData?.policy_expiration_date ||
     primaryData?.account_profile?.expiration_date ||
     primaryData?.profile?.expiration_date ||
     "",

    valuation_date:
     primaryProfile?.valuation_date ||
     primaryProfile?.loss_run_valuation_date ||
     primaryData?.valuation_date ||
     primaryData?.loss_run_valuation_date ||
     primaryData?.evaluation_date ||
     primaryData?.account_profile?.valuation_date ||
     primaryData?.profile?.valuation_date ||
     "",

    insured:
     primaryProfile?.insured ||
     primaryProfile?.business_name ||
     primaryProfile?.named_insured ||
     primaryData?.business_name ||
     "",

    business_name:
     primaryProfile?.business_name ||
     primaryProfile?.insured ||
     primaryProfile?.named_insured ||
     primaryData?.business_name ||
     "",

    policy_number:
     primaryProfile?.policy_number ||
     primaryProfile?.account_number ||
     claimPolicyNumbers[0] ||
     "",

    policies: firstNonEmptyArray(
     primaryData?.policies,
     primaryProfile?.policies,
     primaryData?.account_profile?.policies,
     combinedPolicies,
     fallbackPolicies
    ),

    validation: uploadValidation,
   };


   const safeUploadedProfilePolicy = chooseSafePolicyNumber(
    mergedUploadProfile?.account_number,
    mergedUploadProfile?.customer_number,
    mergedUploadProfile?.policy_number,
    primaryData?.account_safeDisplayProfile?.account_number,
    primaryData?.account_safeDisplayProfile?.customer_number,
    primaryData?.selected_policy_number,
    primaryData?.policy_number
   );

   if (!verifiedUpload && !savedUploadPolicy && safeUploadedProfilePolicy) {
    uploadedProfile.policy_number = safeUploadedProfilePolicy;
   }

   // LOSSQ_UPLOAD_ACCOUNT_FIELDS_ARE_NOT_POLICY_FIELDS_V2
   uploadedProfile.account_number = lossqCleanAccountNumber(uploadedProfile.account_number);
   uploadedProfile.customer_number = lossqCleanAccountNumber(
    uploadedProfile.customer_number || uploadedProfile.account_number
   );

   // LOSSQ_UPLOADED_PROFILE_POLICY_ACCOUNT_SAFETY_NET_V1
   if (!verifiedUpload && !savedUploadPolicy && lossqLooksLikeAccountIdentifier(uploadedProfile.policy_number)) {
    const actualUploadedPolicy = lossqChooseActualPolicyNumber(
    ...(Array.isArray(uploadedProfile?.policies)
      ? uploadedProfile.policies.map((p: any) => p?.policy_number)
      : []),
     primaryProfile?.policy_number,
     primaryData?.policy_number
    );
    if (actualUploadedPolicy) {
     uploadedProfile.policy_number = actualUploadedPolicy;
    }
   }


   // LOSSQ_UPLOAD_PROFILE_FINAL_NORMALIZATION
   const safeMainAccountKey = chooseSafePolicyNumber(
    mergedUploadProfile?.account_number,
    mergedUploadProfile?.customer_number,
    primaryProfile?.account_number,
    primaryProfile?.customer_number,
    primaryData?.account_number,
    primaryData?.customer_number,
    primaryData?.account_safeDisplayProfile?.account_number,
    primaryData?.account_safeDisplayProfile?.customer_number,
    mergedUploadProfile?.policy_number
   );

   if (!verifiedUpload && !savedUploadPolicy && safeMainAccountKey) {
    uploadedProfile.policy_number = safeMainAccountKey;
   }

   // LOSSQ_UPLOAD_PROFILE_ACCOUNT_NUMBER_DISPLAY_FIX_V1
   // Do not display or cache policy numbers as account/customer numbers.
   uploadedProfile.account_number = lossqCleanAccountNumber(uploadedProfile.account_number);
   uploadedProfile.customer_number = lossqCleanAccountNumber(
    uploadedProfile.customer_number || uploadedProfile.account_number
   );
   console.log("LOSSQ_FRONTEND_UPLOADED_PROFILE_DEBUG", {
    account_number: uploadedProfile.account_number,
    customer_number: uploadedProfile.customer_number,
    policy_number: uploadedProfile.policy_number,
    main_policy: uploadedProfile.main_policy,
    policy_numbers: uploadedProfile.policy_numbers,
    policies: uploadedProfile.policies,
    claims: uploadedProfile.claims,
    parsed_claims: uploadedProfile.parsed_claims,
   });

   if (!verifiedUpload) uploadedProfile.evaluation_date = getBestEvaluationDate(uploadedProfile);


   resetProfileAnalyticsState({
    setSummary,
    setDecision,
    setCarrierAppetite,
    setSubmissionReadiness,
    setCarrierMatch,
    setPremiumForecast,
    setSubmissionBuilder,
    setTimeline,
setLazyLoadedTools,
    setLazyToolLoading,
   });
   setBlankWorkspaceMode(false);
   uploadedProfile.account_number = lossqCleanAccountNumber(uploadedProfile.account_number);
   uploadedProfile.customer_number = lossqCleanAccountNumber(uploadedProfile.customer_number);
   setProfile(uploadedProfile);

   // LOSSQ_RELOAD_BACKEND_CLAIMS_AFTER_UPLOAD_V1
   // Upload response intentionally does not carry claim rows.
   // Backend /claims is authoritative, so reload dashboard claims immediately.
   const uploadedPolicyForClaimsReload = chooseSafePolicyNumber(
    uploadedProfile?.policy_number,
   ...(Array.isArray(uploadedProfile?.policies)
     ? uploadedProfile.policies.map((p: any) => p?.policy_number)
     : [])
   );

   if (uploadedPolicyForClaimsReload) {
    const uploadClaimPolicyKeys = Array.from(
     new Set(
      [
       uploadedPolicyForClaimsReload,
      ...(Array.isArray(uploadedProfile?.policies)
        ? uploadedProfile.policies.map((p: any) => p?.policy_number)
        : []),
      ]
      .map((item: any) => normalizePolicyNumber(item))
      .filter(Boolean)
     )
    );

    const uploadClaimsUrl =
     uploadClaimPolicyKeys.length > 0
      ? `${API}/claims/?policy_numbers=${encodeURIComponent(uploadClaimPolicyKeys.join(","))}`
      : `${API}/claims/`;

    console.log("LOSSQ_FRONTEND_RELOAD_CLAIMS_AFTER_UPLOAD", {
     uploadedPolicyForClaimsReload,
     uploadClaimPolicyKeys,
     uploadClaimsUrl,
     policies: uploadedProfile?.policies,
    });

    const uploadClaimsResponse = await fetch(uploadClaimsUrl, {
     headers: {
      Authorization: `Bearer ${getToken() || ""}`,
     },
    });

    const uploadClaimsJson: any[] = uploadClaimsResponse.ok
     ? await uploadClaimsResponse.json()
     : [];

    const uploadCleanClaims = lossqSafeDashboardClaimsFromBackend(
     uploadClaimsJson,
     "upload-direct-claims-reload"
    );

    // LOSSQ_DIRECT_SET_CLAIMS_AFTER_UPLOAD_V1
    console.log("LOSSQ_FRONTEND_DIRECT_CLAIMS_AFTER_UPLOAD", {
     ok: uploadClaimsResponse.ok,
     status: uploadClaimsResponse.status,
     rawCount: Array.isArray(uploadClaimsJson) ? uploadClaimsJson.length : 0,
     cleanedCount: Array.isArray(uploadCleanClaims) ? uploadCleanClaims.length : 0,
     sample: Array.isArray(uploadCleanClaims) ? uploadCleanClaims.slice(0, 3) : [],
    });

    setClaims(uploadCleanClaims);
   }

   // Uploaded profile becomes the active authority for this account.
   // This keeps old old/previous policy rows from appearing inside a new upload's schedule.
   setCachedProfiles([
   ...getCachedProfiles().filter((item: any) => {
     const uploadedKeys = [
      mergedUploadProfile?.policy_number,
      mergedUploadProfile?.account_number,
      mergedUploadProfile?.customer_number,
     ]
     .map((key: any) => normalizePolicyNumber(key))
     .filter(Boolean);

     const itemKeys = [
      item?.policy_number,
      item?.account_number,
      item?.customer_number,
     ]
     .map((key: any) => normalizePolicyNumber(key))
     .filter(Boolean);

     return !itemKeys.some((key: string) => uploadedKeys.includes(key));
    }),
   ]);

   updateProfileList([uploadedProfile]);

   // LOSSQ_PERSIST_UPLOADED_PROFILE_TO_BACKEND_V1

   // Upload-created profiles must be persisted to AccountProfile, not only

   // local browser cache. Browser cache is cleared on logout/login.

   try {

    if (!verifiedUpload && !primarySavedProfile?.id && mergedUploadProfile && typeof mergedUploadProfile === "object") {

     const profileSavePayload = {

      ...mergedUploadProfile,

      business_name:

       mergedUploadProfile.business_name ||

       mergedUploadProfile.insured_name ||

       mergedUploadProfile.account_name ||

       "Uploaded loss run",

      insured_name:

       mergedUploadProfile.insured_name ||

       mergedUploadProfile.business_name ||

       mergedUploadProfile.account_name ||

       "Uploaded loss run",

      policy_number:

       mergedUploadProfile.policy_number ||

       mergedUploadProfile.main_policy ||

       mergedUploadProfile.mainPolicy ||

       "",

      policies:

       Array.isArray(mergedUploadProfile.policies)

        ? mergedUploadProfile.policies

        : Array.isArray(mergedUploadProfile.policy_schedule)

        ? mergedUploadProfile.policy_schedule

        : Array.isArray(mergedUploadProfile.policySchedule)

        ? mergedUploadProfile.policySchedule

        : [],

     };


     const profileSaveRes = await fetch(`${API}/account-profile/`, {

      method: "PUT",

      headers: {

       ...authHeaders(),

       "Content-Type": "application/json",

      },

      body: JSON.stringify(profileSavePayload),

     });


     if (profileSaveRes.ok) {

      const profileSaveData = await safeJson(profileSaveRes);


      const persistedUploadProfile =

       profileSaveData && typeof profileSaveData === "object"

        ? {

         ...mergedUploadProfile,

         ...profileSaveData,

        }

        : mergedUploadProfile;


      setProfile(persistedUploadProfile);

      updateProfileList([persistedUploadProfile]);


     } else {

      console.log("LOSSQ_PERSIST_UPLOADED_PROFILE_TO_BACKEND_V1_FAILED", profileSaveRes.status);

     }

    }

   } catch (persistUploadedProfileError) {

    console.log("LOSSQ_PERSIST_UPLOADED_PROFILE_TO_BACKEND_V1_ERROR", persistUploadedProfileError);

   }


   // LOSSQ_REFRESH_PROFILE_LIST_AFTER_UPLOAD_SAVE_V1
   // Backend upload/upsert is the source of truth. Refresh the saved profile list
   // immediately after upload so newly saved profiles stay visible after refresh/delete.
   try {
    await loadProfileList();
   } catch (profileRefreshError) {
    console.log("LOSSQ_PROFILE_LIST_REFRESH_AFTER_UPLOAD_FAILED", profileRefreshError);
   }
  }

  // Show the freshly parsed claim rows immediately. loadDashboard may fetch
  // LOSSQ_BACKEND_TRUTH_CLAIM_ROWS_V2: do not overwrite backend claims with upload response rows.

  // LOSSQ_UPLOAD_RELOAD_POLICY_NUMBER_MUST_NOT_BE_ACCOUNT_NUMBER_V1
  const uploadedPolicyNumber = savedUploadPolicy || lossqChooseActualPolicyNumber(
  ...(Array.isArray(allUploadProfiles)
    ? allUploadProfiles.flatMap((item: any) =>
      Array.isArray(item?.policies)
       ? item.policies.map((p: any) => p?.policy_number)
       : []
     )
    : []),
   primaryProfile?.policy_number,
   primaryData?.policy_number,
   mergedAccountKey,
   primaryData?.account_profile?.policy_number,
   primaryData?.profile?.policy_number,
   primaryData?.selected_policy_number,
   primaryData?.policy_number,
   combinedPolicies.find((item: any) => item?.policy_number)?.policy_number,
   combinedClaims.find((claim: any) => claim?.policy_number || claim?.policyNumber || claim?.policy_no)?.policy_number
  );

  const uploadPolicySet = Array.from(
   new Set(
    [
     uploadedPolicyNumber,
    ...combinedPolicies.map((item: any) => item?.policy_number),
    ...combinedClaims.map((claim: any) => claim?.policy_number || claim?.policyNumber || claim?.policy_no),
    ]
    .map((item: any) => normalizePolicyNumber(item))
    .filter(Boolean)
   )
  );


  // LOSSQ_FORCE_COMBINED_POLICY_DATES_V1
  const forcedUploadDates = getUniversalUploadPolicyDates(
   uploadResults,
   primaryData,
   primaryProfile,
   allUploadProfiles,
   combinedPolicies,
   combinedClaims
  );

  const forcedDateSource = {
   effective_date:
    mergedUploadProfile?.effective_date ||
    mergedUploadProfile?.policy_effective_date ||
    forcedUploadDates.effective_date ||
    "",
   policy_effective_date:
    mergedUploadProfile?.policy_effective_date ||
    mergedUploadProfile?.effective_date ||
    forcedUploadDates.effective_date ||
    "",
   expiration_date:
    mergedUploadProfile?.expiration_date ||
    mergedUploadProfile?.policy_expiration_date ||
    forcedUploadDates.expiration_date ||
    "",
   policy_expiration_date:
    mergedUploadProfile?.policy_expiration_date ||
    mergedUploadProfile?.expiration_date ||
    forcedUploadDates.expiration_date ||
    "",
   valuation_date:
    mergedUploadProfile?.valuation_date ||
    mergedUploadProfile?.evaluation_date ||
    mergedUploadProfile?.loss_run_valuation_date ||
    forcedUploadDates.valuation_date ||
    "",
   evaluation_date:
    mergedUploadProfile?.evaluation_date ||
    mergedUploadProfile?.valuation_date ||
    forcedUploadDates.valuation_date ||
    "",
  };

  const dateForcedPolicies = lossqForceDatesOntoPolicyRows(combinedPolicies, forcedDateSource);

  const currentUploadSnapshot = {
   uploaded_at: new Date().toISOString(),
   policy_number: normalizePolicyNumber(uploadedPolicyNumber),
   policy_numbers: uploadPolicySet,
   profile: {
   ...(primaryProfile || {}),
   ...((allUploadProfiles || []).reduce((acc: any, item: any) => ({...acc,...(item || {}) }), {})),
   },
   policies: combinedPolicies,
   claims: combinedClaims,
   saved_claim_rows: combinedClaims,
   validation: primaryData?.validation || primaryProfile?.validation || {},
  };
  // LOSSQ_BACKEND_TRUTH_AFTER_UPLOAD_V1
  // Do not cache upload claim rows here. Reload from backend DB after upload.
  clearCachedCurrentUpload();
  clearCachedLastUploadReview();

  if (uploadedPolicyNumber) {
   setCachedSelectedPolicy(uploadedPolicyNumber);
   // LOSSQ_CLEAR_UPLOAD_CLAIM_CACHE_BEFORE_RELOAD_V2
  clearCachedCurrentUpload();
  clearCachedLastUploadReview();
  await loadDashboard(uploadedPolicyNumber);
  } else {
   await loadDashboard();
  }
  // LOSSQ_BACKEND_TRUTH_AFTER_UPLOAD_V1
  // Do not overwrite backend-loaded claims with upload response rows.

  setActiveTool("overview");

  window.setTimeout(() => {
   setMessage("Upload successful.");
  }, 6000);
 } catch (error: any) {
  setMessage(lossqCleanUploadErrorMessage());
 } finally {
  setIsUploading(false);
 }
}

async function downloadPdf(url: string, filename: string, init?: RequestInit) {
 const baseHeaders: Record<string, string> = {
 ...authHeaders(),
 };

 const initHeaders = (init?.headers || {}) as Record<string, string>;

 const res = await fetch(url, {
 ...init,
  headers: {
  ...baseHeaders,
  ...initHeaders,
  },
 });

 if (res.status === 401 || res.status === 403) {
  clearSession();
  router.replace("/login?expired=1");
  return;
 }

 if (!res.ok) {
  let errorText = "";
  try {
   errorText = await res.text();
  } catch {
   errorText = "";
  }

  const shortError = errorText ? errorText.slice(0, 300) : "";
  throw new Error(`Report export failed with status ${res.status}. ${shortError}`);
 }

 const blob = await res.blob();
 const objectUrl = window.URL.createObjectURL(blob);

 const a = document.createElement("a");
 a.href = objectUrl;
 a.download = filename;
 a.click();

 window.URL.revokeObjectURL(objectUrl);
}


// LOSSQ_REPORT_CURRENT_ACCOUNT_ONLY_FRONTEND_V1
function lossqReportPolicyNumbersFromProfile(profileLike: any): string[] {
 const values: string[] = [];

 const add = (value: any) => {
  const normalized = normalizePolicyNumber(value);
  if (normalized && !values.includes(normalized)) values.push(normalized);
 };

 add(profileLike?.policy_number);
 add(profileLike?.account_number);
 add(profileLike?.customer_number);

 const policies = Array.isArray(profileLike?.policies) ? profileLike.policies : [];
 policies.forEach((policy: any) => {
  add(policy?.policy_number);
  add(policy?.policyNumber);
  add(policy?.policy_no);
  add(policy?.policy);
 });

 return values;
}

function lossqFilterReportClaimsToCurrentAccount(rows: any[], policyNumbers: string[]): any[] {
 const policySet = new Set((policyNumbers || []).map((item) => normalizePolicyNumber(item)).filter(Boolean));
 if (policySet.size === 0) return [];

 return lossqFilterRealClaims(Array.isArray(rows) ? rows : []).filter((claim: any) => {
  const claimPolicy = normalizePolicyNumber(
   claim?.policy_number ||
   claim?.policyNumber ||
   claim?.policy_no ||
   claim?.policy ||
   claim?.profile_policy_number ||
   claim?.selected_policy_number ||
   claim?.account_number ||
   claim?.customer_number
  );
  return claimPolicy && policySet.has(claimPolicy);
 });
}


function buildReportQuery() {
 const params = new URLSearchParams();

 const reportProfileId = profile?.id || displayProfile?.id || activeProfileRef.current?.id;
 if (reportProfileId) {
  params.set("profile_id", String(reportProfileId));
 }

 if (profile?.policy_number) {
  params.set("policy_number", profile.policy_number);
 }

 if (safeDisplayProfile?.account_number) {
  params.set("account_number", profile.account_number);
 }

 if (safeDisplayProfile?.customer_number) {
  params.set("customer_number", profile.customer_number);
 }

 const query = params.toString();
 return query ? `?${query}` : "";
}


function buildReportPayload() {
 const currentUpload = getCachedCurrentUpload();
 const cachedUpload = getCachedLastUploadReview();

 const currentUploadClaims = Array.isArray(currentUpload?.claims) ? currentUpload.claims : [];
 const cachedUploadClaims = Array.isArray(cachedUpload?.claims) ? cachedUpload.claims : [];

 const currentUploadPolicies = new Set(
  (Array.isArray(currentUpload?.policy_numbers) ? currentUpload.policy_numbers : [])
  .map((item: any) => normalizePolicyNumber(item))
  .filter(Boolean)
 );

 const currentUploadApplies =
  currentUploadClaims.length > 0 &&
  (activePolicyNumbers.length === 0 && currentUploadClaims.length > 0) ||
  activePolicyNumbers.some((policyNumber) => currentUploadPolicies.has(policyNumber));

 const reportClaims =
  currentUploadApplies
   ? currentUploadClaims
   : visibleClaims.length > 0
   ? visibleClaims
   : claims.length > 0
   ? claims
   : cachedUploadClaims;

 const claimPolicyNumbers = Array.from(
  new Set(
   reportClaims
   .map((claim: any) => claim?.policy_number || claim?.policyNumber || claim?.policy_no)
   .map((item: any) => normalizePolicyNumber(item))
   .filter(Boolean)
  )
 );

 const policyNumbersForReport =
  activePolicyNumbers.length > 0 ? activePolicyNumbers : claimPolicyNumbers;

 // LOSSQ_REPORT_PAYLOAD_SCOPE_FIX_V1
 const safeCurrentReportProfile =
  displayProfile ||
  profile ||
  activeProfileRef.current ||
  currentUpload?.profile ||
  cachedUpload?.profile ||
  {};

 const safeCurrentReportPolicyNumbers = Array.from(
  new Set([
  ...lossqReportPolicyNumbersFromProfile(safeCurrentReportProfile),
  ...lossqReportPolicyNumbersFromProfile(profile),
  ...lossqReportPolicyNumbersFromProfile(activeProfileRef.current),
  ...(Array.isArray(activePolicyNumbers) ? activePolicyNumbers : []),
  ].map((item) => normalizePolicyNumber(item)).filter(Boolean))
 );

  return {
   profile: safeCurrentReportProfile,
   claims: reportClaims,
   language_output: dashboardLanguage,
   language_output_label: dashboardLanguageLabel,
   summary: effectiveSummary || summary || {},
  decision: effectiveDecision || decision || {},
  carrier_appetite: effectiveCarrierAppetite || carrierAppetite || {},
  carrier_match: effectiveCarrierMatch || carrierMatch || {},
  premium_forecast: effectivePremiumForecast || premiumForecast || {},
  submission_readiness: effectiveSubmissionReadiness || submissionReadiness || {},
  policy_numbers_used: safeCurrentReportPolicyNumbers.length > 0 ? safeCurrentReportPolicyNumbers : policyNumbersForReport,
  profile_id: profile?.id || displayProfile?.id || null,
 };
}


async function exportCarrierLossRun() {
 const query = buildReportQuery();

 await downloadPdf(
  `${API}/reports/loss-run-template-pdf${query}`,
  "lossq_carrier_loss_run.pdf"
 );
}


 async function exportExecutiveReport() {
  // LOSSQ_EXECUTIVE_REPORT_ORG_PACKAGE_ACCESS_V1
  // Executive PDF access should follow the organization's paid package/features,
  // not only the owner account. Reports access, PDF exports, carrier packet access,
  // or an unlocked paid dashboard can generate the executive report.
  const canExportExecutivePdf =
   canUseFeature("pdf_exports") ||
   canUseFeature("reports") ||
   canUseFeature("carrier_packet") ||
   isDashboardBillingUnlocked();

  if (!canExportExecutivePdf) {
   setMessage("Executive reports are not included in the current organization package.");
   return;
  }

 const query = buildReportQuery();

 setMessage("Generating executive underwriting report...");

 await downloadPdf(
  `${API}/reports/executive-report-pdf${query}`,
  "lossq_executive_underwriting_report.pdf",
  {
   method: "POST",
   headers: {
    "Content-Type": "application/json",
   },
   body: JSON.stringify(buildReportPayload()),
  }
 );

 setMessage("Executive underwriting report generated.");
}


 async function generateRenewalMemo() {
  const selectedPolicy =
   displayProfile?.policy_number ||
   profile?.policy_number ||
   displayProfile?.account_number ||
   safeDisplayProfile?.account_number ||
   displayProfile?.customer_number ||
   safeDisplayProfile?.customer_number ||
   getCachedSelectedPolicy();

  const selectedName =
   displayProfile?.business_name ||
   displayProfile?.insured ||
   profile?.business_name ||
   profile?.insured ||
   "Selected Account";

  if (!selectedPolicy && visibleClaims.length === 0) {
   setRenewalMemo("Select a policy/account or upload claims first.");
   return;
  }

  setMemoLoading(true);
  setRenewalMemo(`Generating renewal memo for ${selectedPolicy || selectedName}...`);

  const buildLocalMemo = () => {
   const claimsUsed = visibleClaims.length || claims.length || 0;
   const openCount = openClaims || 0;
   const incurred = Number(totalIncurred || 0).toLocaleString();
   const reserve = Number(totalReserve || 0).toLocaleString();
   const riskLevel = effectiveSummary?.renewal_risk_level || localRenewalRiskLevel || "Needs Review";
   const score = effectiveSummary?.renewal_score ?? localRenewalScore ?? "Not Rated";
   const drivers = Array.isArray(effectiveSummary?.renewal_drivers)
    ? effectiveSummary.renewal_drivers
    : localRenewalDrivers || [];
   const concerns = Array.isArray(effectiveSummary?.carrier_concerns)
    ? effectiveSummary.carrier_concerns
    : [];

   return [
    `LOSSQ AI RENEWAL MEMO`,
    ``,
    `Account: ${selectedName}`,
    `Policy / Account Number: ${selectedPolicy || "Not Set"}`,
    `Renewal Score: ${score}`,
    `Renewal Risk Level: ${riskLevel}`,
    `Claims Reviewed: ${claimsUsed}`,
    `Open Claims: ${openCount}`,
    `Total Incurred: $${incurred}`,
    `Total Reserve: $${reserve}`,
    ``,
    `Executive Summary`,
    effectiveSummary?.renewal_summary ||
     `LossQ reviewed the loaded claim activity for ${selectedName}. The account currently reflects ${claimsUsed} claim(s), ${openCount} open claim(s), and $${incurred} in total incurred losses. Renewal risk is ${riskLevel}.`,
    ``,
    `Renewal Drivers`,
   ...(drivers.length ? drivers.map((item: any) => `- ${item}`) : [`- Claims loaded for underwriting review.`]),
    ``,
    `Carrier Concerns`,
   ...(concerns.length ? concerns.map((item: any) => `- ${item}`) : [`- Confirm open claim status, reserve adequacy, and corrective-action documentation before carrier submission.`]),
    ``,
    `Broker Recommendation`,
    effectiveSummary?.broker_recommendation ||
     `Prepare updated loss runs, explain open claims, confirm reserves, document corrective actions, and include a clear broker narrative before approaching renewal markets.`,
   ].join("\n");
  };

  try {
   const memoParams = new URLSearchParams();
   if (selectedPolicy) memoParams.set("policy_number", selectedPolicy);
   memoParams.set("language_output", dashboardLanguage);
   memoParams.set("language_output_label", dashboardLanguageLabel);
   const policy = memoParams.toString() ? `?${memoParams.toString()}` : "";

   const res = await fetch(`${API}/renewal/memo${policy}`, {
    headers: authHeaders(),
   });

   const data = await safeJson(res);

   if (res.status === 401 || res.status === 403) {
    clearSession();
    router.replace("/login?expired=1");
    return;
   }

   if (!res.ok) {
    setRenewalMemo(buildLocalMemo());
    setMessage(`Backend memo route returned ${res.status}. LossQ generated a local renewal memo from visible claims.`);
    return;
   }

   const backendMemo =
    data?.memo ||
    data?.renewal_memo ||
    data?.content ||
    data?.summary ||
    "";

   if (!backendMemo || String(backendMemo).toLowerCase().includes("insufficient")) {
    setRenewalMemo(buildLocalMemo());
    setMessage("Backend memo did not return enough account detail. LossQ generated a local renewal memo from visible claims.");
    return;
   }

   setRenewalMemo(
    `Policy analyzed: ${data?.policy_number || selectedPolicy || "Selected Account"}\nClaims used: ${
     data?.claims_used ?? visibleClaims.length
    }\n\n${backendMemo}`
   );
  } catch (error: any) {
   setRenewalMemo(buildLocalMemo());
   setMessage(`Backend memo failed. LossQ generated a local renewal memo from visible claims.`);
  } finally {
   setMemoLoading(false);
  }
 }


 async function generateCarrierPacket() {
  if (!canUseFeature("carrier_packet")) {
   setMessage("Carrier Packet is not included in the current package.");
   return;
  }

  const query = buildReportQuery();

  setMessage("Generating carrier submission packet...");

  try {
   await downloadPdf(
    `${API}/reports/carrier-packet-pdf${query}`,
    "lossq_carrier_submission_packet.pdf",
    {
     method: "POST",
     headers: {
      "Content-Type": "application/json",
     },
     body: JSON.stringify(buildReportPayload()),
    }
   );

   setMessage("Carrier submission packet generated.");
  } catch (error: any) {
   console.error("Carrier packet POST failed:", error);

   try {
    setMessage("Carrier packet POST failed. Trying fallback export...");

    await downloadPdf(
     `${API}/reports/carrier-packet-pdf${query}`,
     "lossq_carrier_submission_packet.pdf",
     {
      method: "GET",
     }
    );

    setMessage("Carrier submission packet generated using fallback export.");
   } catch (fallbackError: any) {
    console.error("Carrier packet fallback failed:", fallbackError);
    setMessage(
     `Carrier packet failed. ${
      fallbackError?.message || error?.message || "Please refresh and try again."
     }`
    );
   }
  }
 }


 async function prepareCarrierEmail() {
  if (!canUseFeature("carrier_email_draft")) {
   setMessage("Prepare Carrier Email is not included in the current package.");
   return;
  }

  const selectedName =
   displayProfile?.business_name ||
   displayProfile?.insured ||
   profile?.business_name ||
   profile?.insured ||
   "Selected Account";

  const selectedPolicy =
   displayProfile?.policy_number ||
   profile?.policy_number ||
   displayProfile?.account_number ||
   safeDisplayProfile?.account_number ||
   displayProfile?.customer_number ||
   safeDisplayProfile?.customer_number ||
   getCachedSelectedPolicy() ||
   "Not Set";

  const packetChoiceRaw =
   window.prompt(
    "Which packet should LossQ prepare?\n\nType one:\ncarrier\nexecutive\nboth",
    "carrier"
   ) || "carrier";

  const packetChoice = packetChoiceRaw.trim().toLowerCase();

  const useCarrier = packetChoice.includes("carrier") || packetChoice.includes("both");
  const useExecutive = packetChoice.includes("executive") || packetChoice.includes("both");

  if (!useCarrier && !useExecutive) {
   setMessage("Carrier email canceled. Choose carrier, executive, or both.");
   return;
  }

  const recipient =
   window.prompt("Enter carrier / underwriter email address. You can leave this blank.", "") || "";

  setMessage("Preparing packet download and carrier email draft...");

  if (useCarrier) {
   await generateCarrierPacket();
  }

  if (useExecutive) {
   await exportExecutiveReport();
  }

  const claimsUsed = visibleClaims.length || claims.length || 0;
  const riskLevel =
   effectiveSummary?.renewal_risk_level ||
   effectiveSummary?.risk_level ||
   localRenewalRiskLevel ||
   "Needs Review";

  const renewalScore =
   effectiveSummary?.renewal_score ??
   localRenewalScore ??
   "Not Rated";

  const incurred = Number(totalIncurred || 0).toLocaleString();
  const reserve = Number(totalReserve || 0).toLocaleString();
  const openCount = Number(openClaims || 0).toLocaleString();

  const packetLabel =
   useCarrier && useExecutive
    ? "LossQ carrier submission packet and executive underwriting report"
    : useExecutive
    ? "LossQ executive underwriting report"
    : "LossQ carrier submission packet";

  const subject = `Renewal Submission - ${selectedName}`;

  const body = [
   `Good afternoon,`,
   ``,
   `Please see the attached ${packetLabel} for review.`,
   ``,
   `Account: ${selectedName}`,
   `Policy / Account Number: ${selectedPolicy}`,
   `Claims Reviewed: ${claimsUsed}`,
   `Open Claims: ${openCount}`,
   `Total Incurred: $${incurred}`,
   `Outstanding Reserve: $${reserve}`,
   `Renewal Score: ${renewalScore}`,
   `Renewal Risk Level: ${riskLevel}`,
   ``,
   `The submission package includes account profile detail, policy schedule, claim summary, renewal risk analysis, carrier appetite, market positioning, premium forecast, and underwriting recommendations generated through LossQ.`,
   ``,
   `Please let me know if you need updated loss runs, claim narratives, exposure detail, driver safety information, loss-control documentation, or any additional underwriting information for quoting consideration.`,
   ``,
   `Thank you,`,
  ].join("\n");

  const mailtoUrl = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
   subject
  )}&body=${encodeURIComponent(body)}`;

  window.location.href = mailtoUrl;

  setMessage("Carrier email draft opened. Attach the downloaded packet before sending.");
 }

 function copyRenewalMemo() {
  navigator.clipboard.writeText(renewalMemo || "");
  setMessage("Renewal memo copied.");
 }


// LOSSQ_COPILOT_ACCOUNT_POLICY_SET_PAYLOAD_V1
function lossqCopilotPolicyNumbersFromProfile(profileLike: any): string[] {
 const values = [
  profileLike?.policy_number,
  profileLike?.account_number,
  profileLike?.customer_number,
 ...(Array.isArray(profileLike?.policies)
   ? profileLike.policies.map((item: any) => item?.policy_number)
   : []),
 ...(Array.isArray(profileLike?.policy_schedule)
   ? profileLike.policy_schedule.map((item: any) => item?.policy_number)
   : []),
 ];

 return Array.from(
  new Set(
   values
   .map((item) => normalizePolicyNumber(item))
   .filter((item) => item && item !== "POLICY NOT SET" && item !== "NOT SET")
  )
 );
}


// LOSSQ_COPILOT_ACCOUNT_POLICY_SET_PAYLOAD_SAFE_V2
function lossqCopilotPolicyNumbersFromProfileSafe(profileLike: any): string[] {
 const values = [
  profileLike?.policy_number,
  profileLike?.account_number,
  profileLike?.customer_number,
 ...(Array.isArray(profileLike?.policies)
   ? profileLike.policies.map((item: any) => item?.policy_number)
   : []),
 ...(Array.isArray(profileLike?.policy_schedule)
   ? profileLike.policy_schedule.map((item: any) => item?.policy_number)
   : []),
 ];

 return Array.from(
  new Set(
   values
   .map((item) => normalizePolicyNumber(item))
   .filter((item) => item && item !== "POLICY NOT SET" && item !== "NOT SET")
  )
 );
}


function lossqCopilotWantsPackage(question: string) {
 const clean = String(question || "").toLowerCase();
 return /\b(generate|build|create|prepare|make)\b/.test(clean) && /\b(package|submission|carrier packet|packet)\b/.test(clean);
}

async function askCopilot(questionOverride?: string) {
  const question = questionOverride || copilotQuestion;

  if (!question.trim()) {
   setCopilotAnswer("Ask a question first.");
   return;
  }

  setCopilotOpen(true);
  setCopilotLoading(true);
  // LOSSQ_COPILOT_MISSING_VARIABLES_FIX_V1
  const copilotProfile =
   displayProfile ||
   activeProfileRef.current ||
   profile ||
   {};

  const copilotPolicyNumbers = Array.from(
   new Set([
   ...lossqCopilotPolicyNumbersFromProfileSafe(copilotProfile),
   ...lossqCopilotPolicyNumbersFromProfileSafe(activeProfileRef.current),
   ...lossqCopilotPolicyNumbersFromProfileSafe(profile),
   ...(Array.isArray(policySchedule)
     ? policySchedule.map((item: any) => normalizePolicyNumber(item?.policy_number))
     : []),
   ].filter(Boolean))
  );

  const copilotPrimaryPolicy =
   normalizePolicyNumber(copilotProfile?.policy_number) ||
   normalizePolicyNumber(copilotProfile?.account_number) ||
   normalizePolicyNumber(profile?.policy_number) ||
   normalizePolicyNumber(safeDisplayProfile?.account_number) ||
   getCachedSelectedPolicy() ||
   "";

  const copilotVisibleClaims = blankWorkspaceMode ? [] : Array.isArray(claims) ? claims : [];

  if (blankWorkspaceMode || !copilotPrimaryPolicy) {
   setCopilotAnswer(
    "Upload or select a loss run first. Once an account is active, I can answer questions about the file, explain the claims, and build the submission package."
   );
   setCopilotLoading(false);
   return;
  }

  if (lossqCopilotWantsPackage(question)) {
   setCopilotAnswer(`Building the submission package for ${getAccountDisplayName(copilotProfile) || copilotPrimaryPolicy}...`);
   setActiveTool("submission-builder");
   setLazyLoadedTools((prev) => ({...prev, "submission-builder": false }));
   await loadDashboard(copilotPrimaryPolicy, true);
   await loadLazyToolData("submission-builder");
   setCopilotQuestion(question);
   setCopilotAnswer(
    `Done. I opened Submission Builder and generated the carrier-ready package context for ${getAccountDisplayName(copilotProfile) || copilotPrimaryPolicy}. Review the executive summary, policy schedule, claim story, carrier appetite, premium forecast, and readiness notes before sending it out.`
   );
   setCopilotLoading(false);
   return;
  }

  setCopilotAnswer(`Thinking about account ${getAccountDisplayName(copilotProfile) || copilotPrimaryPolicy || "selected account"}...`);

  try {
   const res = await fetch(`${API}/copilot/ask`, {
    method: "POST",
    headers: {
     "Content-Type": "application/json",
    ...authHeaders(),
    },
     body: JSON.stringify({
      question,
      language_output: dashboardLanguage,
      language_output_label: dashboardLanguageLabel,
      policy_number: copilotPrimaryPolicy,
      account_number: copilotProfile?.account_number || copilotProfile?.customer_number || "",
      profile_id: copilotProfile?.id || profile?.id || null,
      policy_numbers: copilotPolicyNumbers,
      visible_claims: copilotVisibleClaims,
      profile: copilotProfile,
    }),
   });

   const data = await safeJson(res);

   if (res.status === 401 || res.status === 403) {
    clearSession();
    router.replace("/login?expired=1");
    return;
   }

   if (!res.ok) {
    setCopilotAnswer(JSON.stringify(data));
    return;
   }

   setCopilotAnswer(
    `Policy analyzed: ${data?.policy_number || copilotPrimaryPolicy}\nClaims used: ${
     data?.claims_used ?? visibleClaims.length
    }\n\n${data?.answer || "No answer returned."}`
   );
   setCopilotQuestion(question);
  } catch {
   setCopilotAnswer("Copilot failed.");
  } finally {
   setCopilotLoading(false);
  }
 }

 async function openClaimRecord(claim: any) {
  if (!claim) return;

  setSelectedClaimDetail(claim);
  setCachedSelectedClaim(claim);

  const claimNumber =
   claim?.claim_number ||
   claim?.claimNumber ||
   claim?.claim_no ||
   claim?.number ||
   "";

  const policyNumber =
   claim?.policy_number ||
   claim?.policyNumber ||
   claim?.policy_no ||
   profile?.policy_number ||
   "";

  if (claim?.id) {
   router.push(
    `/claims/${claim.id}?claim_number=${encodeURIComponent(
     claimNumber
    )}&policy_number=${encodeURIComponent(policyNumber)}`
   );
   return;
  }

  try {
   setMessage(`Opening claim ${getClaimNumberValue(claim)} detail...`);

   const res = await fetch(`${API}/claims/`, { headers: authHeaders() });
   const data = res.ok ? await safeJson(res) : null;

   const serverClaims = Array.isArray(data)
    ? data
    : Array.isArray(data?.claims)
    ? data.claims
    : [];

   const match = serverClaims.find((item: any) => sameClaimRecord(item, claim));

   if (match?.id) {
    const mergedClaim = {
    ...claim,
    ...match,
    };

    setCachedSelectedClaim(mergedClaim);

    router.push(
     `/claims/${match.id}?claim_number=${encodeURIComponent(
      claimNumber || match?.claim_number || ""
     )}&policy_number=${encodeURIComponent(
      policyNumber || match?.policy_number || ""
     )}`
    );
    return;
   }

   setMessage(
    "Claim detail opened in preview because the saved database claim ID was not returned."
   );
  } catch {
   setMessage("Claim detail opened in preview because claim lookup failed.");
  }
 }

 function logout() {
  clearSession();
  router.replace("/login?fresh=1");
 }

const safeDisplayProfile = blankWorkspaceMode
 ? {
  ...(profile || {}),
  account_number: "",
  customer_number: "",
  policies: [],
 }
 : {
  ...(profile || {}),
  account_number: lossqCleanAccountNumber(profile?.account_number),
  customer_number: lossqCleanAccountNumber(profile?.customer_number),
 };

const backendAccountProfile =
 summary?.account_profile ||
 submissionBuilder?.account_profile ||
 premiumForecast?.account_profile ||
 carrierMatch?.account_profile ||
 carrierAppetite?.account_profile ||
 decision?.account_profile ||
 {};

const backendPolicyNumbers = [
...(Array.isArray(summary?.policy_numbers_used) ? summary.policy_numbers_used : []),
...(Array.isArray(submissionBuilder?.policy_numbers_used)
  ? submissionBuilder.policy_numbers_used
  : []),
...(Array.isArray(premiumForecast?.policy_numbers_used)
  ? premiumForecast.policy_numbers_used
  : []),
...(Array.isArray(carrierMatch?.policy_numbers_used) ? carrierMatch.policy_numbers_used : []),
...(Array.isArray(carrierAppetite?.policy_numbers_used)
  ? carrierAppetite.policy_numbers_used
  : []),
...(Array.isArray(decision?.policy_numbers_used) ? decision.policy_numbers_used : []),
];

/*
 Guardrail: backendPolicyNumbers are useful for intelligence widgets, but they must
 NOT drive the Claims tab filter. Some backend endpoints can return stale policy
 numbers from the previously selected account when a newly uploaded file saved
 zero claims. Claims filtering must rely only on the selected profile/account and
 the selected profile's own policy schedule.
*/

const recoveredPolicySchedule = blankWorkspaceMode
 ? []
 : firstNonEmptyArray(
  (activeProfileRef.current?.policies?.length || 0) > 0 ? activeProfileRef.current.policies : null,
  profile?.policies,
  backendAccountProfile?.policies,
  summary?.account_profile?.policies,
  submissionBuilder?.account_profile?.policies
 );

const displayProfile = blankWorkspaceMode
 ? {
  ...(profile || {}),
  account_number: "",
  customer_number: "",
  policies: [],
 }
 : {
  ...(backendAccountProfile || {}),
  ...(profile || {}),
  policies: recoveredPolicySchedule,
 };

const claimBasedPolicySchedule = Object.values(
 (claims || []).reduce((acc: any, claim: any) => {
  const line =
   claim?.line_of_business ||
   claim?.lob ||
   claim?.coverage_line ||
   claim?.coverage ||
   claim?.claim_type ||
   "Other Commercial Line";

  const key = String(line || "Other Commercial Line").trim();

  if (!acc[key]) {
   acc[key] = {
    policy_type: key,
    line_of_business: key,
    coverage: key,
    policy_number:
     claim?.policy_number ||
     displayProfile?.policy_number ||
     displayProfile?.account_number ||
     "",
    writing_carrier:
     claim?.writing_carrier ||
     claim?.carrier_name ||
     displayProfile?.writing_carrier ||
     displayProfile?.carrier_name ||
     "",
    carrier:
     claim?.carrier ||
     claim?.carrier_name ||
     displayProfile?.carrier_name ||
     "",
    effective_date: displayProfile?.effective_date || "",
    expiration_date: displayProfile?.expiration_date || "",
    claim_count: 0,
    total_incurred: 0,
   };
  }

  acc[key].claim_count += 1;
  acc[key].total_incurred += Number(
   claim?.total_incurred ||
   claim?.incurred ||
   claim?.total ||
   0
  );

  return acc;
 }, {})
);

const policySchedule =
 blankWorkspaceMode
  ? []
  : recoveredPolicySchedule.length > 0
  ? recoveredPolicySchedule
  : claimBasedPolicySchedule;

// LOSSQ_AUTO_FILL_EXPOSURE_INPUTS_EFFECT_AFTER_PROFILE_READY_V1
useEffect(() => {
 if (blankWorkspaceMode) return;

 const hasAccount =
  Boolean(displayProfile?.business_name) ||
  Boolean(displayProfile?.insured) ||
  Boolean(displayProfile?.policy_number) ||
  Boolean(displayProfile?.account_number) ||
  (Array.isArray(policySchedule) && policySchedule.length > 0);

 if (!hasAccount) return;

 // LOSSQ_EXPOSURE_AUTOFILL_CLICK_ONLY_V1
 // Do not auto-run exposure auto-fill when the Exposure Inputs page loads.
 // Auto-Fill should only run when the user clicks the button.
}, [
 blankWorkspaceMode,
 displayProfile?.business_name,
 displayProfile?.insured,
 displayProfile?.policy_number,
 displayProfile?.account_number,
 displayProfile?.current_premium,
 displayProfile?.expiring_premium,
 displayProfile?.target_renewal_premium,
 Array.isArray(policySchedule) ? policySchedule.length : 0,
]);


// LOSSQ_FINAL_BAD_POLICY_DISPLAY_GUARDRAIL
const safeDisplayAccountKey = chooseSafePolicyNumber(
 displayProfile?.account_number,
 displayProfile?.customer_number,
 safeDisplayProfile?.account_number,
 safeDisplayProfile?.customer_number,
 displayProfile?.policy_number,
 profile?.policy_number
);

if (isBadPolicyNumberValue(displayProfile?.policy_number) && safeDisplayAccountKey) {
 displayProfile.policy_number = safeDisplayAccountKey;
}

if (isBadPolicyNumberValue(profile?.policy_number) && safeDisplayAccountKey) {
 profile.policy_number = safeDisplayAccountKey;
}


const mainPolicyNumber = blankWorkspaceMode
 ? ""
 : chooseSafePolicyNumber(
...(policySchedule || []).map((item: any) => item?.policy_number),
...(Array.isArray(displayProfile?.policies) ? displayProfile.policies.map((item: any) => item?.policy_number) : []),
...(Array.isArray(profile?.policies) ? profile.policies.map((item: any) => item?.policy_number) : []),
...(claims || []).map((claim: any) => claim?.policy_number || claim?.policyNumber || claim?.policy_no)
);

const activeAccountPolicyNumber = normalizePolicyNumber(displayProfile?.policy_number);
const activeAccountNumber = normalizePolicyNumber(displayProfile?.account_number);
const activeCustomerNumber = normalizePolicyNumber(displayProfile?.customer_number);

const activePolicyNumbers = blankWorkspaceMode
 ? []
 : Array.from(
 new Set(
  [
  ...policySchedule.map((item: any) => item?.policy_number),
   activeAccountPolicyNumber,
   activeAccountNumber,
   activeCustomerNumber,
  ]
  .map((item: any) => normalizePolicyNumber(item))
  .filter(Boolean)
 )
);

const hasActiveAccount = !blankWorkspaceMode && Boolean(
 getAccountDisplayName(displayProfile) ||
  displayProfile?.carrier_name ||
  displayProfile?.policy_number ||
  activePolicyNumbers.length > 0 ||
  summary?.claims_used != null
);
const filteredVisibleClaims = claims;

const currentUploadReview = getCachedCurrentUpload();
const currentUploadClaims = Array.isArray(currentUploadReview?.claims)
 ? currentUploadReview.claims
 : [];
const currentUploadPolicySet = new Set(
 [
  currentUploadReview?.profile?.policy_number,
  currentUploadReview?.safeDisplayProfile?.account_number,
 ...(Array.isArray(currentUploadReview?.policy_numbers)
   ? currentUploadReview.policy_numbers
   : []),
 ...(Array.isArray(currentUploadReview?.policies)
   ? currentUploadReview.policies.map((item: any) => item?.policy_number)
   : []),
 ]
 .map((item: any) => normalizePolicyNumber(item))
 .filter(Boolean)
);
const currentUploadMatches = currentUploadClaims.filter((claim: any) => {
 const claimPolicy = getClaimPolicyNumber(claim);

 if (activePolicyNumbers.length > 0) {
  return activePolicyNumbers.includes(claimPolicy);
 }

 if (currentUploadPolicySet.size > 0) {
  return currentUploadPolicySet.has(claimPolicy);
 }

 return false;
});

const lastUploadReview = getCachedLastUploadReview();
const lastUploadClaims = Array.isArray(lastUploadReview?.claims)
 ? lastUploadReview.claims
 : [];
const lastUploadPolicySet = new Set(
 [
  lastUploadReview?.profile?.policy_number,
  lastUploadReview?.safeDisplayProfile?.account_number,
 ...(Array.isArray(lastUploadReview?.policies)
   ? lastUploadReview.policies.map((item: any) => item?.policy_number)
   : []),
 ]
 .map((item: any) => normalizePolicyNumber(item))
 .filter(Boolean)
);


// LOSSQ_SAFE_DASHBOARD_CLAIMS_FROM_BACKEND_V1
// Backend /claims rows are already organization-scoped saved claim records.
// Keep the strict filter first, but do not let an over-strict frontend filter
// hide valid saved backend claims from dashboard cards after upload.
function lossqSafeDashboardClaimsFromBackend(rows: any, sourceLabel = "claims-api"): any[] {
 // LOSSQ_SAFE_DASHBOARD_CLAIMS_FROM_BACKEND_V2
 // Keep all valid backend-saved claims. The strict frontend filter can drop valid
 // specialty lines such as Liquor Liability, Cyber, Dealer Open Lot, Inland Marine,
 // Cargo, Professional Liability, D&O, EPLI, and other universal commercial lines.
 const rawRows = Array.isArray(rows) ? rows : [];
 const strictRows = lossqFilterRealClaims(rawRows);
 const fallbackRows = lossqFilterRealClaims(rawRows);

 if (fallbackRows.length > strictRows.length) {
  console.warn("LOSSQ_SAFE_DASHBOARD_CLAIMS_FROM_BACKEND_FALLBACK", {
   sourceLabel,
   rawCount: rawRows.length,
   strictCount: strictRows.length,
   fallbackCount: fallbackRows.length,
  });

  return fallbackRows;
 }

 return strictRows;
}

// LOSSQ_VISIBLE_CLAIMS_BACKEND_ONLY_V2
// Claims Analysis and dashboard cards must display backend /claims rows only.
// filteredVisibleClaims is preferred, but if its local policy filter drops valid backend rows,
// fall back to the backend claims state so saved claims still render after upload.
const backendOnlyClaimsForDisplay = lossqSafeDashboardClaimsFromBackend(
 claims,
 "render-claims-state"
);
const visibleClaims = blankWorkspaceMode
 ? []
 : backendOnlyClaimsForDisplay.length >= filteredVisibleClaims.length
 ? backendOnlyClaimsForDisplay
 : filteredVisibleClaims.length > 0
 ? filteredVisibleClaims
 : backendOnlyClaimsForDisplay;


const validatedVisibleClaims = lossqFilterRealClaims(visibleClaims);
const claimsForDashboard = blankWorkspaceMode ? [] : validatedVisibleClaims;
// LOSSQ_VISIBLE_CLAIMS_RENDER_DEBUG_V1
console.log("LOSSQ_VISIBLE_CLAIMS_RENDER_DEBUG", {
 blankWorkspaceMode,
 rawClaims: Array.isArray(claims) ? claims.length : 0,
 filteredVisibleClaims: Array.isArray(filteredVisibleClaims) ? filteredVisibleClaims.length : 0,
 visibleClaims: Array.isArray(visibleClaims) ? visibleClaims.length : 0,
});

const intelligenceClaims = claimsForDashboard;
const validatedClaimsAvailable = intelligenceClaims.length > 0;

const backendMetrics =
 summary?.renewal_metrics ||
 summary?.metrics ||
 decision?.decision_metrics ||
 carrierAppetite?.appetite_metrics ||
 premiumForecast?.forecast_metrics ||
 submissionBuilder?.supporting_intelligence?.summary?.renewal_metrics ||
 submissionBuilder?.supporting_intelligence?.summary?.metrics ||
 {};

const backendClaimsUsed =
 summary?.claims_used ??
 submissionBuilder?.claims_used ??
 premiumForecast?.claims_used ??
 carrierMatch?.claims_used ??
 carrierAppetite?.claims_used ??
 decision?.claims_used;

const totalClaims = hasActiveAccount
 ? claimsForDashboard.length
 : Number(backendMetrics?.total_claims ?? backendClaimsUsed ?? 0);

const openClaims = hasActiveAccount
 ? claimsForDashboard.filter((c: any) => String(c.status || "").toLowerCase() === "open").length
 : Number(backendMetrics?.open_claims ?? 0);

const totalIncurred = hasActiveAccount
 ? claimsForDashboard.reduce((sum: number, c: any) => sum + getClaimIncurred(c), 0)
 : Number(backendMetrics?.total_incurred ?? 0);

const openVisibleClaims = claimsForDashboard.filter((claim: any) => isOpenClaimStatus(claim));
const closedVisibleClaims = claimsForDashboard.filter((claim: any) => !isOpenClaimStatus(claim));
const groupedVisibleClaims = [...openVisibleClaims,...closedVisibleClaims];
const claimAnalysisPageCount = Math.max(1, Math.ceil(groupedVisibleClaims.length / CLAIMS_ANALYSIS_PAGE_SIZE));
const boundedClaimAnalysisPage = Math.min(Math.max(claimAnalysisPage, 1), claimAnalysisPageCount);
const claimAnalysisPageStartIndex = (boundedClaimAnalysisPage - 1) * CLAIMS_ANALYSIS_PAGE_SIZE;
const claimAnalysisPageEndIndex = Math.min(claimAnalysisPageStartIndex + CLAIMS_ANALYSIS_PAGE_SIZE, groupedVisibleClaims.length);

useEffect(() => {
 setClaimAnalysisPage(1);
}, [activeTool, claims.length, profile?.id, profile?.business_name]);

useEffect(() => {
 if (claimAnalysisPage > claimAnalysisPageCount) {
  setClaimAnalysisPage(claimAnalysisPageCount);
 }
}, [claimAnalysisPage, claimAnalysisPageCount]);

// LOSSQ_DASHBOARD_CLAIM_ATTORNEY_FLAG_STRICT_V5
const lossqDashboardClaimFlagV1 = (claim: any) => {
 const cleanLocal = (value: any) => String(value ?? "").replace(/\s+/g, " ").trim();

 const isExplicitYes = (value: any) => {
  if (value === true) return true;
  const clean = cleanLocal(value).toLowerCase();
  return ["yes", "y", "true", "1"].includes(clean);
 };

 const isExplicitNo = (value: any) => {
  if (value === false) return true;
  const clean = cleanLocal(value).toLowerCase();
  return [
   "no",
   "n",
   "false",
   "0",
   "none",
   "n/a",
   "na",
   "none present",
   "not present",
   "no attorney",
   "no attorney present",
   "no litigation",
   "no litigation present",
   "no suit",
   "no suit filed",
   "not represented",
   "unrepresented",
  ].includes(clean);
 };

 const attorneyValues = [
  claim?.attorney_assigned,
  claim?.attorneyAssigned,
  claim?.attorney_involved,
  claim?.attorneyInvolved,
 ];

 if (attorneyValues.some(isExplicitYes)) {
  return "Attorney";
 }

 // Do NOT trust claim.litigation or claim.litigation_flag here.
 // Those generic fields can be polluted by account-level notes and mark every claim.
 const suitValues = [
  claim?.suit_filed,
  claim?.suitFiled,
 ];

 if (suitValues.some(isExplicitYes)) {
  return "Litigation";
 }

 const statusValues = [
  claim?.litigation_status,
  claim?.litigationStatus,
  claim?.attorney_status,
  claim?.attorneyStatus,
 ];

 if ([...attorneyValues, ...suitValues, ...statusValues].some(isExplicitNo)) {
  return "None";
 }

 for (const value of statusValues) {
  const clean = cleanLocal(value).toLowerCase();

  if (!clean || ["unknown", "not set", "-", "pending review"].includes(clean)) {
   continue;
  }

  if (
   clean.includes("none present") ||
   clean.includes("not present") ||
   clean.includes("no attorney") ||
   clean.includes("no litigation") ||
   clean.includes("no suit") ||
   clean.includes("not represented") ||
   clean.includes("unrepresented")
  ) {
   return "None";
  }

  if (["attorney assigned", "attorney involved", "counsel assigned", "represented"].includes(clean)) {
   return "Attorney";
  }

  if (["litigation", "litigated", "suit filed", "lawsuit filed"].includes(clean)) {
   return "Litigation";
  }
 }

 const existingFlag = cleanLocal(
  claim?.flag ||
   claim?.claim_flag ||
   claim?.claimFlag ||
   claim?.risk_flag ||
   claim?.riskFlag
 );

 const existingLower = existingFlag.toLowerCase();

 // Do not trust legacy/generated legal flags because they may be account-level or polluted.
 if (["attorney", "litigation", "suit", "open reserve", "none", "no", "n/a", "na", "-", "unknown", "not set"].includes(existingLower)) {
  return "None";
 }

 return existingFlag || "None";
};

const lossqDashboardClaimIsFlaggedV1 = (claim: any) => {
 return lossqDashboardClaimFlagV1(claim) !== "None";
};

const lossqDashboardClaimAttorneyLitigationV1 = (claim: any) => {
 const flag = lossqDashboardClaimFlagV1(claim).toLowerCase();
 return flag.includes("attorney") || flag.includes("litigation") || flag.includes("suit");
};

const localClaimTotal = intelligenceClaims.reduce((sum: number, c: any) => sum + getClaimIncurred(c), 0);
const localOpenClaimCount = intelligenceClaims.filter((claim: any) => isOpenClaimStatus(claim)).length;
const localLitigationCount = intelligenceClaims.filter((c: any) => {
 return lossqDashboardClaimAttorneyLitigationV1(c);
}).length;
const localLargeLossCount = intelligenceClaims.filter((c: any) => getClaimIncurred(c) >= 50000).length;
const localRenewalPenalty = Math.min(70, localOpenClaimCount * 10 + localLitigationCount * 15 + localLargeLossCount * 10 + Math.max(0, intelligenceClaims.length - 3) * 4);
const localRenewalScore = intelligenceClaims.length > 0 ? Math.max(30, 92 - localRenewalPenalty) : null;
const localRenewalRiskLevel =
 localRenewalScore == null
  ? "Insufficient Data"
  : localRenewalScore >= 80
  ? "Low"
  : localRenewalScore >= 65
  ? "Moderate"
  : localRenewalScore >= 50
  ? "High"
  : "Critical";
const localCarrierAppetiteScore = localRenewalScore == null ? null : Math.max(20, Math.min(95, localRenewalScore - localLargeLossCount * 4));
const localSubmissionReadinessScore = intelligenceClaims.length > 0 ? Math.min(95, 70 + Math.min(20, visibleClaims.length * 3)) : null;

const backendInsufficientText = JSON.stringify({ summary, decision, carrierAppetite, submissionReadiness, premiumForecast, carrierMatch }).toLowerCase();
const backendSaysInsufficient =
 backendInsufficientText.includes("insufficient") ||
 backendInsufficientText.includes("no account-specific claims") ||
 backendInsufficientText.includes("no account specific claims") ||
 backendInsufficientText.includes("no validated claims") ||
 backendInsufficientText.includes("not parsed or validated") ||
 backendInsufficientText.includes("claims were not parsed") ||
 backendInsufficientText.includes("no carrier match generated") ||
 Number(backendClaimsUsed || 0) === 0;

const localRenewalDrivers = [
 `${intelligenceClaims.length} claim(s) analyzed for the selected account.`,
 `${localOpenClaimCount} open claim(s).`,
 `$${Number(localClaimTotal || 0).toLocaleString()} total incurred.`,
 `${localLargeLossCount} large loss claim(s) at or above $50,000.`,
 `${localLitigationCount} litigation/attorney indicator(s).`,
];

const effectiveSummary = summary;
const effectiveDecision = decision;

// Local claim lines remain available only for display helpers, charts, and claim detail views.
// They are no longer used to manufacture Renewal Risk or Underwriter Decision scores.
const localClaimLines = Array.from(
 new Set(
  intelligenceClaims
  .map((claim: any) =>
    String(
     claim?.line_of_business ||
      claim?.lineOfBusiness ||
      claim?.claim_type ||
      claim?.claimType ||
      claim?.coverage ||
      ""
    ).toLowerCase()
   )
  .filter(Boolean)
 )
);

const appetiteHasAuto = localClaimLines.some(
 (line) => line.includes("auto") || line.includes("truck")
);
const appetiteHasGL = localClaimLines.some(
 (line) => line.includes("general") || line.includes("liability")
);
const appetiteHasWC = localClaimLines.some(
 (line) => line.includes("worker") || line.includes("comp")
);
const appetiteHasCargo = localClaimLines.some((line) => line.includes("cargo"));

const appetiteOpenClaimsCount = intelligenceClaims.filter((claim: any) =>
 isOpenClaimStatus(claim)
).length;

const appetiteTotalReserve = intelligenceClaims.reduce((sum: number, claim: any) => {
 return (
  sum +
  toMoneyNumber(
   claim?.reserve_amount ||
    claim?.reserveAmount ||
    claim?.reserve ||
    claim?.outstanding_reserve ||
    0
  )
 );
}, 0);

const appetiteHasLargeLoss = intelligenceClaims.some(
 (claim: any) => getClaimIncurred(claim) >= 50000
);

const appetiteHasOpenReserveConcern =
 appetiteOpenClaimsCount > 0 && appetiteTotalReserve > 25000;

const localCarrierBuckets = [];

if (appetiteHasAuto) {
 localCarrierBuckets.push({
  carrier_type: appetiteHasOpenReserveConcern
   ? "Transportation / Commercial Auto Selective Market"
   : "Transportation-Focused Standard Auto Market",
  match_score: Math.max(
   35,
   Math.min(92, (localCarrierAppetiteScore || 60) + (appetiteHasOpenReserveConcern ? -8 : 6))
  ),
  fit: appetiteHasOpenReserveConcern ? "Conditional fit" : "Strong fit",
 });
}

if (appetiteHasGL) {
 localCarrierBuckets.push({
  carrier_type: appetiteHasLargeLoss
   ? "Regional Casualty / General Liability Selective Market"
   : "Regional General Liability Market",
  match_score: Math.max(
   35,
   Math.min(90, (localCarrierAppetiteScore || 60) + (appetiteHasLargeLoss ? -5 : 4))
  ),
  fit: appetiteHasLargeLoss ? "Moderate fit with narrative" : "Moderate fit",
 });
}

if (appetiteHasWC) {
 localCarrierBuckets.push({
  carrier_type:
   appetiteOpenClaimsCount > 0
    ? "Workers Comp Loss-Sensitive Market"
    : "Workers Comp Standard Market",
  match_score: Math.max(
   35,
   Math.min(88, (localCarrierAppetiteScore || 60) - (appetiteOpenClaimsCount > 0 ? 6 : 0))
  ),
  fit: appetiteOpenClaimsCount > 0 ? "Conditional fit" : "Standard fit",
 });
}

if (appetiteHasCargo) {
 localCarrierBuckets.push({
  carrier_type: "Motor Truck Cargo Market",
  match_score: Math.max(40, Math.min(90, (localCarrierAppetiteScore || 60) + 3)),
  fit: "Line-specific fit",
 });
}

if (localCarrierBuckets.length === 0) {
 localCarrierBuckets.push({
  carrier_type: "Commercial Casualty Market",
  match_score: localCarrierAppetiteScore || 60,
  fit: "Needs coverage classification",
 });
}

const effectiveCarrierAppetite = carrierAppetite;


// LOSSQ_EXPOSURE_PREMIUM_FORECAST_LINK_V1
// LOSSQ_FORCE_FILE_EXPOSURE_PREMIUM_FORECAST_V1
function parsePremiumInput(value: any): number {
 if (value === null || value === undefined) return 0;

 if (typeof value === "number") {
  return Number.isFinite(value) ? value : 0;
 }

 const cleaned = String(value)
 .replace(/[$,]/g, "")
 .replace(/[^0-9.-]/g, "")
 .trim();

 const parsed = Number(cleaned);
 return Number.isFinite(parsed) ? parsed : 0;
}

function isInsufficientBackendMessage(value: any) {
 const text = String(value || "").toLowerCase();

 return (
  !text ||
  text.includes("insufficient") ||
  text.includes("no validated claims") ||
  text.includes("no carrier match generated") ||
  text.includes("claims were not parsed") ||
  text.includes("not parsed or validated") ||
  text.includes("claims were not validated") ||
  text.includes("no account-specific claims") ||
  text.includes("no account specific claims") ||
  text.includes("no forecast generated")
 );
}

// LOSSQ_EXPOSURE_FORECAST_OVERRIDE_PRIORITY_V1
const profileCurrentPremium =
 parsePremiumInput(profile?.current_premium) ||
 parsePremiumInput(displayProfile?.current_premium) ||
 parsePremiumInput(profile?.expiring_premium) ||
 parsePremiumInput(displayProfile?.expiring_premium);

const manualTargetRenewalPremium =
 parsePremiumInput(profile?.target_renewal_premium) ||
 parsePremiumInput(displayProfile?.target_renewal_premium);

const exposureInputsHavePremiumOverride =
 profileCurrentPremium > 0 || manualTargetRenewalPremium > 0;

const hasRealCurrentPremium =
 profileCurrentPremium > 0 ||
 parsePremiumInput(premiumForecast?.current_premium) > 0 ||
 parsePremiumInput(premiumForecast?.currentPremium) > 0;

const realCurrentPremium =
 profileCurrentPremium ||
 parsePremiumInput(premiumForecast?.current_premium) ||
 parsePremiumInput(premiumForecast?.currentPremium) ||
 0;

const manualTargetIncreasePercent =
 manualTargetRenewalPremium > 0 && realCurrentPremium > 0
  ? Math.round(((manualTargetRenewalPremium - realCurrentPremium) / realCurrentPremium) * 100)
  : null;

const localPremiumIncreasePercent =
 manualTargetIncreasePercent != null
  ? manualTargetIncreasePercent
  : intelligenceClaims.length > 0
  ? localRenewalRiskLevel === "Low"
   ? 5
   : localRenewalRiskLevel === "Moderate"
   ? 12
   : localRenewalRiskLevel === "High"
   ? 25
   : 40
  : null;

const localPremiumConfidence =
 intelligenceClaims.length > 0
  ? Math.min(85, 55 + Math.min(30, intelligenceClaims.length * 5))
  : null;

const localPremiumBestCase =
 localPremiumIncreasePercent != null
  ? Math.max(0, localPremiumIncreasePercent - 8)
  : null;

const localPremiumWorstCase =
 localPremiumIncreasePercent != null
  ? localPremiumIncreasePercent + 18
  : null;

const localExpectedRenewalPremium =
 manualTargetRenewalPremium > 0
  ? manualTargetRenewalPremium
  : hasRealCurrentPremium && localPremiumIncreasePercent != null
  ? Math.round(realCurrentPremium * (1 + localPremiumIncreasePercent / 100))
  : null;

const premiumBackendHasUsableForecast =
 !exposureInputsHavePremiumOverride &&
 parsePremiumInput(premiumForecast?.current_premium) > 0 &&
 parsePremiumInput(premiumForecast?.expected_renewal_premium) > 0 &&
 !isInsufficientBackendMessage(premiumForecast?.forecast_summary);

const localForecastDrivers =
 intelligenceClaims.length > 0
  ? [
    `${intelligenceClaims.length} validated claim row(s) loaded for the selected account.`,
    `${localOpenClaimCount} open claim(s) affecting renewal pressure.`,
    `$${Number(localClaimTotal || 0).toLocaleString()} total incurred losses.`,
    `${localLargeLossCount} large loss claim(s) at or above $50,000.`,
    `${localLitigationCount} litigation/attorney indicator(s).`,
    manualTargetRenewalPremium > 0
     ? `Manual target renewal premium of $${Number(manualTargetRenewalPremium || 0).toLocaleString()} was used as the renewal premium override.`
     : hasRealCurrentPremium
     ? `Current premium of $${Number(realCurrentPremium || 0).toLocaleString()} was used to estimate renewal premium.`
     : "Current premium/exposure data is missing, so LossQ is showing a claim-based pressure estimate instead of a renewal dollar projection.",
   ]
  : ["No validated claims were available."];

// LOSSQ_PREMIUM_FORECAST_USE_EXPOSURE_DERIVED_FILE_DATA_V1
const profileDerivedExposure = deriveExposureInputsFromPolicyRows(profile);
const displayDerivedExposure = deriveExposureInputsFromPolicyRows(displayProfile);
const fileExposureCurrentPremium =
 parsePremiumInput(profile?.current_premium) ||
 parsePremiumInput(displayProfile?.current_premium) ||
 parsePremiumInput(profileDerivedExposure?.current_premium) ||
 parsePremiumInput(displayDerivedExposure?.current_premium) ||
 parsePremiumInput(profile?.expiring_premium) ||
 parsePremiumInput(displayProfile?.expiring_premium) ||
 parsePremiumInput(profileDerivedExposure?.expiring_premium) ||
 parsePremiumInput(displayDerivedExposure?.expiring_premium);

const fileExposureTargetRenewalPremium =
 parsePremiumInput(profile?.target_renewal_premium) ||
 parsePremiumInput(displayProfile?.target_renewal_premium) ||
 parsePremiumInput(profileDerivedExposure?.target_renewal_premium) ||
 parsePremiumInput(displayDerivedExposure?.target_renewal_premium) ||
 parsePremiumInput(displayDerivedExposure?.target_renewal_premium);

const fileExposureHasPremiumData = fileExposureCurrentPremium > 0;

const fileExposureIncreasePercent =
 fileExposureTargetRenewalPremium > 0 && fileExposureCurrentPremium > 0
  ? Math.round(
    ((fileExposureTargetRenewalPremium - fileExposureCurrentPremium) /
     fileExposureCurrentPremium) *
     100
   )
  : localPremiumIncreasePercent;

const fileExposureExpectedRenewalPremium =
 fileExposureTargetRenewalPremium > 0
  ? fileExposureTargetRenewalPremium
  : fileExposureCurrentPremium > 0 && fileExposureIncreasePercent != null
  ? Math.round(fileExposureCurrentPremium * (1 + fileExposureIncreasePercent / 100))
  : null;

const effectivePremiumForecast =
 fileExposureHasPremiumData
  ? {
    forecast_type: "premium_projection",
    data_source: "saved_file_exposure_inputs",
    current_premium: fileExposureCurrentPremium,
    expected_renewal_premium: fileExposureExpectedRenewalPremium || 0,
    expected_increase_percent: fileExposureIncreasePercent,
    confidence_score: localPremiumConfidence || 80,
    best_case_percent:
     fileExposureIncreasePercent != null
      ? Math.max(0, fileExposureIncreasePercent - 5)
      : null,
    likely_range_percent:
     fileExposureIncreasePercent != null
      ? `${Math.max(0, fileExposureIncreasePercent - 5)}% to ${
        fileExposureIncreasePercent + 10
       }%`
      : "-",
    worst_case_percent:
     fileExposureIncreasePercent != null
      ? fileExposureIncreasePercent + 10
      : null,
    forecast_drivers: [
     "Premium Forecast is using actual Exposure Inputs from the uploaded account file, not stale modeled backend premium.",
     `Current premium from Exposure Inputs: $${Number(
      fileExposureCurrentPremium || 0
     ).toLocaleString()}.`,
     fileExposureTargetRenewalPremium > 0
      ? `Target renewal premium override from Exposure Inputs: $${Number(
        fileExposureTargetRenewalPremium || 0
       ).toLocaleString()}.`
      : `Expected renewal premium was calculated from current premium and claim-based renewal pressure.`,
     `${intelligenceClaims.length} account-specific claim row(s) are included in the renewal pressure review.`,
     `$${Number(localClaimTotal || 0).toLocaleString()} total incurred losses from the uploaded account data.`,
    ],
    forecast_summary:
     fileExposureTargetRenewalPremium > 0
      ? `LossQ used the actual saved Exposure Inputs from the account file. Current premium is $${Number(
        fileExposureCurrentPremium || 0
       ).toLocaleString()} and target renewal premium is $${Number(
        fileExposureTargetRenewalPremium || 0
       ).toLocaleString()}, creating an estimated ${
        fileExposureIncreasePercent ?? 0
       }% renewal change.`
      : `LossQ used the actual saved Exposure Inputs from the account file. Current premium is $${Number(
        fileExposureCurrentPremium || 0
       ).toLocaleString()} and expected renewal premium is $${Number(
        fileExposureExpectedRenewalPremium || 0
       ).toLocaleString()} based on the uploaded account claim activity and exposure basis.`,
    claims_used: intelligenceClaims.length,
    policy_numbers_used:
     activePolicyNumbers.length > 0
      ? activePolicyNumbers
      : Array.from(currentUploadPolicySet),
   }
  : validatedClaimsAvailable
  ? {
   ...(premiumForecast || {}),
    forecast_type: "claim_based_pressure_estimate",
    current_premium: null,
    expected_renewal_premium: null,
    expected_increase_percent: localPremiumIncreasePercent,
    confidence_score: localPremiumConfidence,
    best_case_percent: localPremiumBestCase,
    likely_range_percent:
     localPremiumIncreasePercent != null
      ? `${Math.max(0, localPremiumIncreasePercent - 5)}% to ${
        localPremiumIncreasePercent + 10
       }%`
      : "-",
    worst_case_percent: localPremiumWorstCase,
    forecast_drivers: localForecastDrivers,
    forecast_summary: `LossQ has validated claim rows for this account, but no current premium or exposure basis was provided. No renewal dollar amount is being projected. The displayed ${
     localPremiumIncreasePercent ?? 0
    }% is a claims-derived renewal pressure estimate based on claim frequency, severity, open claims, litigation indicators, and total incurred losses.`,
    claims_used: intelligenceClaims.length,
    policy_numbers_used:
     activePolicyNumbers.length > 0
      ? activePolicyNumbers
      : Array.from(currentUploadPolicySet),
    data_source: "backend_engine_only",
   }
  : premiumForecast;


const premiumAccuracyStatus = (() => {
 const currentPremium = Number(effectivePremiumForecast?.current_premium || 0);
 const expectedRenewal = Number(effectivePremiumForecast?.expected_renewal_premium || 0);

 const hasUniversalExposureBasis = Boolean(
  displayProfile?.payroll ||
   displayProfile?.revenue ||
   displayProfile?.sales ||
   displayProfile?.receipts ||
   displayProfile?.employee_count ||
   displayProfile?.employeeCount ||
   displayProfile?.vehicle_count ||
   displayProfile?.vehicleCount ||
   displayProfile?.driver_count ||
   displayProfile?.driverCount ||
   displayProfile?.property_tiv ||
   displayProfile?.tiv ||
   displayProfile?.building_value ||
   displayProfile?.contents_value ||
   displayProfile?.square_footage ||
   displayProfile?.location_count ||
   displayProfile?.unit_count ||
   displayProfile?.class_code ||
   displayProfile?.class_codes ||
   displayProfile?.limits ||
   displayProfile?.deductible ||
   displayProfile?.retention ||
   displayProfile?.experience_mod ||
   displayProfile?.mod ||
   displayProfile?.coverage_limit ||
   displayProfile?.cyber_revenue ||
   displayProfile?.professional_revenue ||
   displayProfile?.cargo_limit ||
   displayProfile?.umbrella_limit ||
   displayProfile?.exposure_basis
 );

 const detectedLines = Array.from(
  new Set(
   [
   ...policySchedule.map((item: any) =>
     String(
      item?.policy_type ||
       item?.line_coverage ||
       item?.line_of_business ||
       item?.coverage ||
       ""
     ).trim()
    ),
   ...intelligenceClaims.map((claim: any) =>
     String(
      claim?.line_of_business ||
       claim?.lob ||
       claim?.coverage_line ||
       claim?.coverage ||
       claim?.claim_type ||
       ""
     ).trim()
    ),
   ].filter(Boolean)
  )
 );

 const lineText =
  detectedLines.length > 0
   ? detectedLines.slice(0, 6).join(", ")
   : "commercial lines of business";

 if (!currentPremium || currentPremium <= 0) {
  return {
   level: "Premium Projection Unavailable",
   confidence: "Insufficient",
   message:
    `Add current premium and exposure basis before relying on a renewal dollar projection. LossQ can still show claim-based renewal pressure across ${lineText}.`,
   allowDollarProjection: false,
  };
 }

 if (!hasUniversalExposureBasis) {
  return {
   level: "Limited Confidence Projection",
   confidence: "Limited",
   message:
    "Current premium is available, but exposure data is missing. Add the exposure basis for the applicable line of business, such as payroll, revenue, sales, class codes, property values, TIV, limits, deductibles, retention, vehicle/unit counts, employee count, or location data.",
   allowDollarProjection: true,
  };
 }

 if (validatedClaimsAvailable && expectedRenewal > 0) {
  return {
   level: "High Confidence Estimate",
   confidence: "Strong",
   message:
    `LossQ has current premium, claim activity, and exposure basis for ${lineText}. This is a defensible renewal premium range, not a guaranteed carrier quote.`,
   allowDollarProjection: true,
  };
 }

 return {
  level: "Moderate Confidence Estimate",
  confidence: "Moderate",
  message:
   "LossQ has partial premium and exposure data. Confirm claim totals, exposure changes, limits, deductibles, retention, class codes, coverage terms, and carrier appetite before final pricing.",
  allowDollarProjection: true,
 };
})();

const backendTopCarriersAreUsable =
 Array.isArray(carrierMatch?.top_carriers) &&
 carrierMatch.top_carriers.length > 0 &&
 !carrierMatch.top_carriers.some((item: any) =>
  isInsufficientBackendMessage(
   `${item?.carrier || ""} ${item?.reason || ""} ${item?.fit || ""} ${item?.summary || ""}`
  )
 );

const realCarrierDatabaseAvailable = Boolean(
 carrierMatch?.carrier_database_enabled ||
  carrierMatch?.real_carrier_database_enabled ||
  carrierMatch?.source === "carrier_database" ||
  carrierMatch?.data_source === "carrier_database"
);

const lineBasedMarketCategories = [];

if (appetiteHasAuto) {
 lineBasedMarketCategories.push({
  market_category: appetiteHasOpenReserveConcern
   ? "Transportation selective market"
   : "Transportation standard market",
  match_score: Math.max(
   35,
   Math.min(92, (localCarrierAppetiteScore || 60) + (appetiteHasOpenReserveConcern ? -8 : 6))
  ),
  fit: appetiteHasOpenReserveConcern
   ? "Conditional market category"
   : "Strong market category",
  reason: appetiteHasOpenReserveConcern
   ? "Auto liability is present with open reserve pressure. Underwriters will need reserve notes, claim status, driver controls, and corrective actions."
   : "Auto liability claims are present, but current visible reserve pressure appears manageable.",
 });
}

if (appetiteHasGL) {
 lineBasedMarketCategories.push({
  market_category: appetiteHasLargeLoss
   ? "Regional casualty selective market"
   : "Regional general liability market",
  match_score: Math.max(
   35,
   Math.min(90, (localCarrierAppetiteScore || 60) + (appetiteHasLargeLoss ? -5 : 4))
  ),
  fit: appetiteHasLargeLoss
   ? "Moderate market category with narrative"
   : "Moderate market category",
  reason: appetiteHasLargeLoss
   ? "General liability or casualty severity may require a detailed loss narrative before standard-market placement."
   : "General liability exposure appears marketable through regional casualty channels based on visible claims.",
 });
}

if (appetiteHasWC) {
 lineBasedMarketCategories.push({
  market_category:
   appetiteOpenClaimsCount > 0
    ? "Workers comp loss-sensitive market"
    : "Workers comp standard market",
  match_score: Math.max(
   35,
   Math.min(88, (localCarrierAppetiteScore || 60) - (appetiteOpenClaimsCount > 0 ? 6 : 0))
  ),
  fit: appetiteOpenClaimsCount > 0
   ? "Conditional market category"
   : "Standard market category",
  reason: appetiteOpenClaimsCount > 0
   ? "Open claim activity may require loss-sensitive underwriting review."
   : "Workers comp exposure can be reviewed in standard channels if payroll/exposure data supports it.",
 });
}

if (appetiteHasCargo) {
 lineBasedMarketCategories.push({
  market_category: "Motor truck cargo market",
  match_score: Math.max(40, Math.min(90, (localCarrierAppetiteScore || 60) + 3)),
  fit: "Line-specific market category",
  reason: "Cargo exposure should be reviewed separately using cargo losses, limits, radius, commodities, and theft controls.",
 });
}

if (lineBasedMarketCategories.length === 0) {
 lineBasedMarketCategories.push({
  market_category: "Needs coverage classification",
  match_score: localCarrierAppetiteScore || 0,
  fit: "Not enough line-of-business data",
  reason: "LossQ needs validated policy line or coverage data before recommending a market category.",
 });
}

const sortedMarketCategories = lineBasedMarketCategories.sort(
 (a, b) => Number(b.match_score || 0) - Number(a.match_score || 0)
);

const effectiveCarrierMatch = carrierMatch;


const effectiveSubmissionReadiness = submissionReadiness;

const scheduleClaimStats = visibleClaims.reduce((acc: AnyObject, claim: any) => {
 const claimPolicy = getClaimPolicyNumber(claim);
 if (!claimPolicy) return acc;

 if (!acc[claimPolicy]) {
  acc[claimPolicy] = { count: 0, totalIncurred: 0 };
 }

 acc[claimPolicy].count += 1;
 acc[claimPolicy].totalIncurred += getClaimIncurred(claim);

 return acc;
}, {});

const flaggedClaims = hasActiveAccount
 ? visibleClaims.filter((c: any) => lossqDashboardClaimIsFlaggedV1(c)).length
 : Number(backendMetrics?.flagged_claims ?? 0);

const totalClaimsDisplay = hasActiveAccount ? totalClaims : "-";
const openClaimsDisplay = hasActiveAccount ? openClaims : "-";
const totalIncurredDisplay = hasActiveAccount
 ? `$${Number(totalIncurred || 0).toLocaleString()}`
 : "-";
const flaggedClaimsDisplay = hasActiveAccount ? flaggedClaims : "-";

const totalReserve = hasActiveAccount
 ? visibleClaims.reduce(
   (sum: number, c: any) =>
    sum + toMoneyNumber(c?.reserve_amount ?? c?.reserve ?? c?.outstanding_reserve),
   0
  )
 : Number(backendMetrics?.total_reserve ?? timeline?.total_reserve ?? 0);

const closedClaims = hasActiveAccount
 ? visibleClaims.filter((c: any) => String(c.status || "").toLowerCase() === "closed").length
 : Number(backendMetrics?.closed_claims ?? Math.max(totalClaims - openClaims, 0));

const litigationClaims = hasActiveAccount
 ? visibleClaims.filter((c: any) => {
   const text = `${c?.litigation || ""} ${c?.claim_status || ""} ${c?.description || ""}`.toLowerCase();
   return text.includes("litigation") || text.includes("litigated") || text.includes("attorney");
  }).length
 : Number(backendMetrics?.litigation_claims ?? 0);

function chartHasData(rows: any[]) {
 return Array.isArray(rows) && rows.some((item) => Number(item?.value || 0) > 0);
}

function buildVisibleClaimYearlyData() {
 const grouped: Record<string, number> = {};

 visibleClaims.forEach((claim: any) => {
  const rawDate = claim?.loss_date || claim?.date_of_loss || claim?.claim_date || "Unknown";
  const yearMatch = String(rawDate).match(/(20\d{2}|19\d{2})/);
  const year = yearMatch?.[1] || "Unknown";
  grouped[year] = (grouped[year] || 0) + getClaimIncurred(claim);
 });

 return objectToChartData(grouped);
}

function buildVisibleClaimLineData() {
 const grouped: Record<string, number> = {};

 visibleClaims.forEach((claim: any) => {
  const line =
   claim?.line_of_business ||
   claim?.coverage ||
   claim?.policy_type ||
   claim?.lob ||
   "Unknown";

  grouped[String(line)] = (grouped[String(line)] || 0) + getClaimIncurred(claim);
 });

 return objectToChartData(grouped);
}

function buildPolicyScheduleLineData() {
 const grouped: Record<string, number> = {};

 policySchedule.forEach((policy: any) => {
  const line =
   policy?.policy_type ||
   policy?.line_coverage ||
   policy?.line_of_business ||
   policy?.coverage ||
   "Policy";

  const policyNumber = normalizePolicyNumber(policy?.policy_number);
  const scheduledIncurred = Number(
   scheduleClaimStats[policyNumber]?.totalIncurred ?? policy?.total_incurred ?? 0
  );

  if (scheduledIncurred > 0) {
   grouped[String(line)] = (grouped[String(line)] || 0) + scheduledIncurred;
  }
 });

 return objectToChartData(grouped);
}

const chartSourceReady = hasActiveAccount && (visibleClaims.length > 0 || claims.length > 0);
const chartTimeline = chartSourceReady ? timeline : {};
const chartBackendMetrics = chartSourceReady ? backendMetrics : {};

const timelineLossTrendData = objectToChartData(chartTimeline?.incurred_by_year || {});
const backendLossTrendData = objectToChartData(chartBackendMetrics?.yearly_incurred || {});
const visibleLossTrendData = buildVisibleClaimYearlyData();
const lossTrendData = chartSourceReady && chartHasData(timelineLossTrendData)
 ? timelineLossTrendData
 : chartSourceReady && chartHasData(backendLossTrendData)
 ? backendLossTrendData
 : chartSourceReady && chartHasData(visibleLossTrendData)
 ? visibleLossTrendData
 : chartSourceReady && totalIncurred > 0
 ? [{ name: "Account Total", value: totalIncurred }]
 : [];

const timelineAgingData = objectToChartData(chartTimeline?.open_claim_aging || {});
const agingData = chartSourceReady && chartHasData(timelineAgingData)
 ? timelineAgingData
 : chartSourceReady && totalClaims > 0
 ? [
   { name: "Open", value: openClaims },
   { name: "Closed", value: closedClaims },
  ]
 : [];

const timelineSeverityData = objectToChartData(chartTimeline?.severity_heatmap || {});
const severityData = chartSourceReady && chartHasData(timelineSeverityData)
 ? timelineSeverityData
 : chartSourceReady && totalClaims > 0
 ? [
   { name: "Standard Claims", value: Math.max(totalClaims - litigationClaims - flaggedClaims, 0) },
   { name: "Flagged", value: flaggedClaims },
   { name: "Litigation", value: litigationClaims },
   { name: "Open", value: openClaims },
  ].filter((item) => Number(item.value || 0) > 0)
 : [];

const timelineLineData = objectToChartData(chartTimeline?.incurred_by_line || {});
const visibleLineData = buildVisibleClaimLineData();
const policyLineData = buildPolicyScheduleLineData();
const lineData = chartSourceReady && chartHasData(timelineLineData)
 ? timelineLineData
 : chartSourceReady && chartHasData(visibleLineData)
 ? visibleLineData
 : chartSourceReady && chartHasData(policyLineData)
 ? policyLineData
 : chartSourceReady && totalIncurred > 0
 ? [{ name: "Account Total", value: totalIncurred }]
 : [];

const reservePressureDisplay =
 chartSourceReady
  ? chartTimeline?.reserve_pressure ||
   (totalReserve > totalIncurred && totalReserve > 0
    ? "High"
    : openClaims > 0
    ? "Elevated"
    : "Low")
  : "-";

const trendNoteDisplay =
 timeline?.trend_note ||
 (totalClaims > 0
  ? `LossQ reviewed ${totalClaims} account-specific claim(s), including ${openClaims} open claim(s), ${litigationClaims} litigation claim(s), $${Number(totalIncurred || 0).toLocaleString()} incurred, and $${Number(totalReserve || 0).toLocaleString()} reserved.`
  : "No trend intelligence available yet.");

// LOSSQ_MODEL_PREDICTION_CHARTS_V1
function lossqChartNumber(value: any): number {
 if (value === null || value === undefined) return 0;
 if (typeof value === "number") return Number.isFinite(value) ? value : 0;

 const cleaned = String(value)
 .replace(/[$,%]/g, "")
 .replace(/[^0-9.-]/g, "")
 .trim();

 const parsed = Number(cleaned);
 return Number.isFinite(parsed) ? parsed : 0;
}

const modelScoreChartData = [
 {
  name: "Renewal Score",
  value: lossqChartNumber(effectiveSummary?.renewal_score),
 },
 {
  name: "Quote Probability",
  value: lossqChartNumber(
   effectiveDecision?.quote_probability ?? effectiveDecision?.renewal_probability
  ),
 },
 {
  name: "Marketability",
  value: lossqChartNumber(effectiveDecision?.marketability_score),
 },
 {
  name: "Carrier Appetite",
  value: lossqChartNumber(effectiveCarrierAppetite?.carrier_appetite_score),
 },
 {
  name: "Submission Readiness",
  value: lossqChartNumber(
   effectiveSubmissionReadiness?.submission_readiness_score ??
    submissionBuilder?.submission_readiness_score
  ),
 },
].filter((item) => Number(item.value || 0) > 0);

const premiumForecastRangeData = [
 {
  name: "Best Case",
  value: lossqChartNumber(effectivePremiumForecast?.best_case_percent),
 },
 {
  name: "Expected",
  value: lossqChartNumber(effectivePremiumForecast?.expected_increase_percent),
 },
 {
  name: "Worst Case",
  value: lossqChartNumber(effectivePremiumForecast?.worst_case_percent),
 },
].filter((item) => Number.isFinite(Number(item.value)));

const modelLineSummarySource =
 effectiveSummary?.renewal_metrics?.line_summary ||
 effectiveDecision?.decision_metrics?.line_summary ||
 effectivePremiumForecast?.forecast_metrics?.line_summary ||
 submissionBuilder?.line_of_business_summary ||
 [];

const modelLossDriverLineData = Array.isArray(modelLineSummarySource)
 ? modelLineSummarySource
  .map((item: any) => ({
    name:
     item?.line_of_business ||
     item?.line ||
     item?.name ||
     item?.coverage ||
     "Unknown",
    incurred: lossqChartNumber(item?.total_incurred),
    reserve: lossqChartNumber(item?.reserve_amount),
    claims: lossqChartNumber(item?.claim_count),
    litigation: lossqChartNumber(item?.litigation_claims),
   }))
  .filter(
    (item: any) =>
     item.incurred > 0 ||
     item.reserve > 0 ||
     item.claims > 0 ||
     item.litigation > 0
   )
  .sort((a: any, b: any) => b.incurred - a.incurred)
  .slice(0, 8)
 : [];

const modelChartNarrative =
 effectiveSummary?.predicted_carrier_reaction ||
 effectivePremiumForecast?.forecast_summary ||
 effectiveDecision?.underwriter_decision_summary ||
 "Model prediction charts will populate after renewal intelligence, carrier appetite, premium forecast, and submission readiness are loaded.";


 if (!authReady) {
  return <LoadingScreen title="Checking session..." subtitle="Validating your LossQ access" />;
 }

 if (dashboardLoading) {
  return <LoadingScreen title="Loading LossQ..." subtitle="Preparing underwriting workspace" />;
 }

 if (dashboardError) {
  // LOSSQ_SCROLL_TO_TOP_ON_TOOL_CHANGE_V1

  useEffect(() => {

   if (typeof window === "undefined") return;


   window.requestAnimationFrame(() => {

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });

    document.documentElement.scrollTop = 0;

    document.body.scrollTop = 0;

   });

  }, [activeTool]);

  return (
   <main className="min-h-screen bg-[#020617] text-white flex items-center justify-center px-6">
{/* LOSSQ_EXTRACTION_REVIEW_BANNER_RENDER_V1 */}
    <LossQExtractionReviewBanner profile={Array.isArray(profiles) && profiles.length > 0 ? profiles[0] : null} />
<div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#1d4ed855,transparent_35%),radial-gradient(circle_at_bottom_right,#0ea5e955,transparent_30%)]" />
    <div className="relative bg-white/10 backdrop-blur-xl border border-red-400/40 rounded-3xl p-10 max-w-lg w-full text-center shadow-2xl">
     <h1 className="text-3xl font-bold mb-4 text-red-300">Dashboard Error</h1>
     <p className="text-slate-300 mb-6">{dashboardError}</p>

     <button
      onClick={() => loadDashboard()}
      className="bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-xl font-semibold shadow-lg shadow-blue-600/30"
     >
      Retry
     </button>

     <button
      onClick={logout}
      className="block mx-auto mt-4 text-slate-400 hover:text-white text-sm"
     >
      Return to login
     </button>
    </div>
   </main>
  );
 }

 if (!billingLoaded) {
  return (
   <LoadingScreen
    title="Checking billing..."
    subtitle="Confirming your active LossQ subscription before loading dashboard data."
   />
  );
 }

 if (!isDashboardBillingUnlocked()) {
  return (
   <main className="min-h-screen bg-[#050816] text-white flex items-center justify-center px-6">
    <div className="max-w-xl w-full rounded-3xl border border-cyan-400/30 bg-slate-950/90 p-8 shadow-2xl shadow-cyan-500/10">
     <div className="mb-5 inline-flex rounded-full border border-amber-400/40 bg-amber-400/10 px-4 py-2 text-sm font-semibold text-amber-200">
      Payment Required
     </div>

     <h1 className="text-3xl font-black tracking-tight">
      Activate billing to access LossQ
     </h1>

     <p className="mt-4 text-slate-300 leading-relaxed">
      {getDashboardPaymentLockMessage()}
     </p>

     <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
      This protects the dashboard, claims workspace, uploads, renewal tools,
      carrier packets, reports, and AI underwriting tools from unpaid access.
     </div>

     <div className="mt-7 flex flex-col sm:flex-row gap-3">
      <button
       type="button"
       onClick={() => router.push("/pricing?required=dashboard")}
       className="rounded-xl bg-cyan-400 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-300"
      >
       Choose a Plan
      </button>

      <button
       type="button"
       onClick={() => window.location.reload()}
       className="rounded-xl border border-white/15 px-5 py-3 font-bold text-white hover:bg-white/10"
      >
       Refresh Billing
      </button>


       <button
        type="button"
        onClick={openBetaFeedbackEmail}
        className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-400/20"
       >
        Report Issue
       </button>
<button
       type="button"
       onClick={logout}
       className="rounded-xl border border-red-400/30 px-5 py-3 font-bold text-red-200 hover:bg-red-500/10"
      >
       Log Out
      </button>
     </div>
    </div>
   </main>
  );
 }

 return (
  <main className="min-h-screen bg-[#020617] text-white overflow-x-hidden">
   <div className="fixed inset-0 bg-[radial-gradient(circle_at_top_left,#1d4ed866,transparent_28%),radial-gradient(circle_at_top_right,#0ea5e955,transparent_30%),radial-gradient(circle_at_bottom,#312e8155,transparent_35%)]" />
   <div className="fixed inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:72px_72px] opacity-20" />

   <div className="relative flex min-h-screen">
    <aside
 className="hidden lg:flex fixed left-4 top-4 bottom-4 w-72 shrink-0 flex-col rounded-3xl border border-white/10 bg-slate-950/85 backdrop-blur-2xl p-5 z-50 overflow-y-auto shadow-[0_0_50px_rgba(59,130,246,0.18)]"
>
 <div className="mb-8">
  <img
   src="/lossq-logo-style2.png"
   alt="LossQ"
   className="w-full rounded-2xl border border-blue-400/20 shadow-[0_0_35px_rgba(59,130,246,0.22)]"
  />

  <div className="mt-4 text-center">
   <div className="text-xs uppercase tracking-[0.35em] text-blue-300">
    Underwriting Intelligence Platform
   </div>
  </div>
 </div>

 <ToolButton active={activeTool === "overview"} onClick={() => changeActiveTool("overview")}>
   {dashboardText.overview}
 </ToolButton>

 <ToolButton active={activeTool === "profiles"} onClick={() => changeActiveTool("profiles")}>
   {dashboardText.profiles}
 </ToolButton>

 <ToolButton active={activeTool === "upload"} onClick={() => changeActiveTool("upload")}>
   {dashboardText.upload}
 </ToolButton>

 <ToolButton active={activeTool === "exposure-inputs"} onClick={() => changeActiveTool("exposure-inputs")}>
   {dashboardText.exposureInputs}
 </ToolButton>

 <ToolButton active={activeTool === "submission-builder"} onClick={() => changeActiveTool("submission-builder")}>
   {dashboardText.submissionBuilder}
 </ToolButton>

 <ToolButton active={activeTool === "renewal-risk"} onClick={() => changeActiveTool("renewal-risk")}>
   {dashboardText.renewalRisk}
 </ToolButton>

 <ToolButton active={activeTool === "premium-forecast"} onClick={() => changeActiveTool("premium-forecast")}>
  {dashboardText.premiumForecast}
 </ToolButton>

 <ToolButton active={activeTool === "decision"} onClick={() => changeActiveTool("decision")}>
  {dashboardText.decision}
 </ToolButton>

 <ToolButton active={activeTool === "carrier-appetite"} onClick={() => setActiveTool("carrier-appetite")}>
   {dashboardText.carrierAppetite}
 </ToolButton>

 <ToolButton active={activeTool === "submission-readiness"} onClick={() => setActiveTool("submission-readiness")}>
  {dashboardText.submissionReadiness}
 </ToolButton>

 <ToolButton active={activeTool === "carrier-match"} onClick={() => changeActiveTool("carrier-match")}>
  {dashboardText.carrierMatch}
 </ToolButton>

 <ToolButton active={activeTool === "summary"} onClick={() => changeActiveTool("summary")}>
  {dashboardText.summary}
 </ToolButton>

 <ToolButton active={activeTool === "memo"} onClick={() => changeActiveTool("memo")}>
  {dashboardText.memo}
 </ToolButton>

 <ToolButton active={activeTool === "charts"} onClick={() => changeActiveTool("charts")}>
  {dashboardText.charts}
 </ToolButton>

 <ToolButton active={activeTool === "claims"} onClick={() => changeActiveTool("claims")}>
  {dashboardText.claims}
 </ToolButton>

 <div className="mt-auto space-y-3 pt-6 border-t border-white/10">
  {/* LOSSQ_VISIBLE_REPORT_ISSUE_NAVBUTTON_V1 */}
  <button
   type="button"
   onClick={openBetaFeedbackEmail}
   className="w-full rounded-xl border border-yellow-300/60 bg-yellow-300 px-5 py-3 font-bold text-slate-950 shadow-lg shadow-yellow-300/30 hover:bg-yellow-200"
  >
   Report Issue
  </button>

  <NavButton href="/settings">Settings</NavButton>

  <a
   href="/carrier-workspace"
   className="btn-purple block text-center"
  >
   Carrier Workspace
  </a>

  <button
   onClick={logout}
   className="btn-danger w-full"
  >
   Logout
  </button>
 </div>
</aside>

    <section className="flex-1 px-4 sm:px-5 md:px-8 py-6 md:py-8 pb-32 max-w-7xl mx-auto w-full lg:ml-72">
     <header className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between mb-8">
      <div>
       <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-sm text-blue-200 mb-5">
        <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_18px_#60a5fa]" />
        AI Underwriting Command Center
       </div>

       <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight break-words">
        LossQ Dashboard
       </h1>

     {betaAccessLabel && (
      <div className="mt-3 inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-cyan-100">
       {betaAccessLabel}
      </div>
     )}


        <p className="text-slate-300 mt-3 max-w-2xl">
         {dashboardText.dashboardIntro}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
       <button onClick={() => setCopilotOpen(true)} className="btn-primary">
        Open Copilot
       </button>
       <button onClick={logout} className="btn-danger lg:hidden">
        Logout
       </button>
      </div>
     </header>


     {showNewUserWelcome && (
      <div className="mb-8 rounded-3xl border border-cyan-400/30 bg-cyan-400/10 p-6 shadow-[0_0_40px_rgba(34,211,238,0.12)]">
       <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
         <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-cyan-200">
          Welcome to LossQ
         </div>

         <h2 className="text-2xl font-black tracking-tight text-white">
          Welcome, {newUserWelcomeName || "there"}.
         </h2>

         <p className="mt-2 text-sm font-semibold text-cyan-100">
          Your underwriting workspace is ready.
         </p>

         <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          LossQ was built to help brokers and agencies turn loss runs into carrier-ready underwriting intelligence. Start by uploading a loss run, reviewing the account profile, adding exposure inputs, and then generating renewal risk, carrier appetite, premium forecast, submission packets, and carrier email drafts from one place.
         </p>

         <div className="mt-5 grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
           <p className="text-sm font-black text-white">1. Upload loss runs</p>
           <p className="mt-1 text-xs leading-5 text-slate-400">
            Import PDF, CSV, or Excel files and let LossQ organize claim activity.
           </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
           <p className="text-sm font-black text-white">2. Add exposure inputs</p>
           <p className="mt-1 text-xs leading-5 text-slate-400">
            Add premium, payroll, revenue, drivers, vehicles, limits, and underwriting context.
           </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
           <p className="text-sm font-black text-white">3. Build the submission</p>
           <p className="mt-1 text-xs leading-5 text-slate-400">
            Generate carrier packets, renewal memos, and prefilled carrier email drafts.
           </p>
          </div>
         </div>
        </div>

        <div className="flex shrink-0">
         <button
          onClick={dismissNewUserWelcome}
          className="rounded-xl border border-white/10 px-4 py-2 text-sm font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"
         >
          Got it
         </button>
        </div>
       </div>
      </div>
     )}


     <div className="lg:hidden glass-panel p-3 mb-6 overflow-x-auto sticky top-3 z-40">
      <div className="flex gap-2 min-w-max">
       <MobileToolButton active={activeTool === "overview"} onClick={() => changeActiveTool("overview")}>{dashboardText.overview}</MobileToolButton>
       <MobileToolButton active={activeTool === "profiles"} onClick={() => changeActiveTool("profiles")}>{dashboardText.profiles}</MobileToolButton>
       <MobileToolButton active={activeTool === "upload"} onClick={() => changeActiveTool("upload")}>{dashboardText.upload}</MobileToolButton>
       {/* LOSSQ_MOBILE_REPORT_SETTINGS_NAV_V1 */}
       <button
        type="button"
        onClick={openBetaFeedbackEmail}
        className="shrink-0 rounded-xl border border-yellow-300/60 bg-yellow-300 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-yellow-300/20"
       >
        Report Issue
       </button>
       <a
        href="/settings"
        className="shrink-0 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/15"
       >
        Settings
       </a>
        <MobileToolButton active={activeTool === "exposure-inputs"} onClick={() => changeActiveTool("exposure-inputs")}>{dashboardText.exposureInputs}</MobileToolButton>
        <MobileToolButton active={activeTool === "renewal-risk"} onClick={() => changeActiveTool("renewal-risk")}>{dashboardText.renewalRisk}</MobileToolButton>
        <MobileToolButton active={activeTool === "decision"} onClick={() => changeActiveTool("decision")}>{dashboardText.decision}</MobileToolButton>
        <MobileToolButton active={activeTool === "carrier-appetite"} onClick={() => setActiveTool("carrier-appetite")}>{dashboardText.carrierAppetite}</MobileToolButton>
        <MobileToolButton active={activeTool === "submission-readiness"} onClick={() => setActiveTool("submission-readiness")}>{dashboardText.submissionReadiness}</MobileToolButton>
        <MobileToolButton active={activeTool === "carrier-match"} onClick={() => changeActiveTool("carrier-match")}>{dashboardText.carrierMatch}</MobileToolButton>
<MobileToolButton active={activeTool === "premium-forecast"} onClick={() => changeActiveTool("premium-forecast")}>
 {dashboardText.premiumForecast}
</MobileToolButton>
<MobileToolButton active={activeTool === "submission-builder"} onClick={() => changeActiveTool("submission-builder")}>
  {dashboardText.submissionBuilder}
</MobileToolButton>
       <MobileToolButton active={activeTool === "summary"} onClick={() => changeActiveTool("summary")}>{dashboardText.summary}</MobileToolButton>
       <MobileToolButton active={activeTool === "memo"} onClick={() => changeActiveTool("memo")}>{dashboardText.memo}</MobileToolButton>
       <MobileToolButton active={activeTool === "charts"} onClick={() => changeActiveTool("charts")}>{dashboardText.charts}</MobileToolButton>
       <MobileToolButton active={activeTool === "claims"} onClick={() => changeActiveTool("claims")}>{dashboardText.claims}</MobileToolButton>
      </div>
     </div>

     {message && (
      <div className="glass-panel mb-6 p-4 text-slate-200 border-blue-400/20">
       {lossqSimplifyUploadSuccessMessage(message)}
      </div>
     )}

     {activeTool === "overview" && (
      <>
       <section className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
         <MetricCard title={dashboardText.totalClaims} value={totalClaimsDisplay} />
         <MetricCard title={dashboardText.openClaims} value={openClaimsDisplay} />
         <MetricCard title={dashboardText.totalIncurred} value={totalIncurredDisplay} />
        <MetricCard title="Renewal Score" value={effectiveSummary?.renewal_score ?? "-"} />
       </section>

       <section className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
         <MetricCard title={dashboardText.riskLevel} value={effectiveSummary?.renewal_risk_level || "Not Rated"} />
         <MetricCard title={dashboardText.renewalProbability} value={effectiveDecision?.renewal_probability != null ? `${effectiveDecision.renewal_probability}%` : "-"} />
         <MetricCard title={dashboardText.carrierAppetite} value={effectiveCarrierAppetite?.carrier_appetite_score != null ? `${effectiveCarrierAppetite.carrier_appetite_score}/100` : "-"} />
         <MetricCard title={dashboardText.submissionReadiness} value={effectiveSubmissionReadiness?.submission_readiness_score != null ? `${effectiveSubmissionReadiness.submission_readiness_score}/100` : "-"} />
       </section>

       {/* LOSSQ_DASHBOARD_MARKET_CONTEXT_PANEL_V2 */}
       {(() => {
        const marketContext = displayProfile?.market_context || displayProfile?.marketContext || {};
        const regionContext = marketContext?.region_context || marketContext?.regionContext || {};
        const narrativeContext = marketContext?.narrative_localization || marketContext?.narrativeLocalization || {};

        const cleanMarketText = (value: any) => String(value ?? "").replace(/\s+/g, " ").trim();
        const upperMarketText = (value: any) => cleanMarketText(value).toUpperCase();

        // LOSSQ_MARKET_CONTEXT_COMPANY_PROFILE_DISPLAY_V2
        const storedMarketText = (key: string) => {
         try {
          return typeof window !== "undefined" ? cleanMarketText(localStorage.getItem(key)) : "";
         } catch {
          return "";
         }
        };

        const languageOutputLabel = (value: any) => {
         const clean = cleanMarketText(value).toLowerCase();

         const labels: Record<string, string> = {
          english: "English",
          en: "English",
          french: "French / Français",
          fr: "French / Français",
          spanish: "Spanish / Español",
          es: "Spanish / Español",
          portuguese: "Portuguese / Português",
          pt: "Portuguese / Português",
          german: "German / Deutsch",
          de: "German / Deutsch",
          italian: "Italian / Italiano",
          it: "Italian / Italiano",
          dutch: "Dutch / Nederlands",
          nl: "Dutch / Nederlands",
          arabic: "Arabic / العربية",
          ar: "Arabic / العربية",
          chinese: "Chinese / 中文",
          zh: "Chinese / 中文",
          japanese: "Japanese / 日本語",
          ja: "Japanese / 日本語",
          korean: "Korean / 한국어",
          ko: "Korean / 한국어",
          hindi: "Hindi / हिन्दी",
          hi: "Hindi / हिन्दी",
          punjabi: "Punjabi / ਪੰਜਾਬੀ",
          pa: "Punjabi / ਪੰਜਾਬੀ",
          urdu: "Urdu / اردو",
          ur: "Urdu / اردو",
          vietnamese: "Vietnamese / Tiếng Việt",
          vi: "Vietnamese / Tiếng Việt",
          tagalog: "Tagalog / Filipino",
          filipino: "Tagalog / Filipino",
          tl: "Tagalog / Filipino",
          polish: "Polish / Polski",
          pl: "Polish / Polski",
          russian: "Russian / Русский",
          ru: "Russian / Русский",
          ukrainian: "Ukrainian / Українська",
          uk: "Ukrainian / Українська",
          greek: "Greek / Ελληνικά",
          el: "Greek / Ελληνικά",
          turkish: "Turkish / Türkçe",
          tr: "Turkish / Türkçe",
          hebrew: "Hebrew / עברית",
          he: "Hebrew / עברית",
          swahili: "Swahili / Kiswahili",
          sw: "Swahili / Kiswahili",
         };

         return labels[clean] || cleanMarketText(value) || "English";
        };

        const canadianProvinceRegulators: Record<string, string> = {
         ON: "FSRA",
         BC: "BCFSA",
         AB: "AIC",
         QC: "AMF",
         MB: "Insurance Council of Manitoba",
         SK: "Insurance Councils of Saskatchewan",
         NS: "Nova Scotia Superintendent of Insurance",
         NB: "FCNB",
         PE: "PEI Superintendent of Insurance",
         NL: "Digital Government and Service NL",
         YT: "Yukon Superintendent of Insurance",
         NT: "NWT Superintendent of Insurance",
         NU: "Nunavut Superintendent of Insurance",
        };

        const rawCountry = cleanMarketText(
         displayProfile?.market_country ||
          displayProfile?.marketCountry ||
          marketContext?.country ||
          storedMarketText("lossq_market_country")
        );

        const marketRegion = upperMarketText(
         displayProfile?.market_region_code ||
          displayProfile?.marketRegionCode ||
          marketContext?.region_code ||
          marketContext?.regionCode ||
          displayProfile?.province_code ||
          displayProfile?.province ||
          displayProfile?.state ||
          storedMarketText("lossq_market_region_code")
        );

        const rawCurrency = upperMarketText(
         displayProfile?.market_currency ||
          displayProfile?.marketCurrency ||
          marketContext?.currency ||
          regionContext?.currency ||
          storedMarketText("lossq_market_currency")
        );

        const postalValue = cleanMarketText(
         displayProfile?.postal_code ||
          displayProfile?.postalCode ||
          displayProfile?.postcode ||
          displayProfile?.zip_code ||
          displayProfile?.zipCode
        );

        const carrierSignal = cleanMarketText(
         displayProfile?.carrier_name ||
          displayProfile?.carrierName ||
          displayProfile?.writing_carrier ||
          displayProfile?.writingCarrier ||
          displayProfile?.insurer ||
          displayProfile?.carrier
        ).toLowerCase();

        const hasCanadianPostalCode = /^[A-Z]\d[A-Z][ -]?\d[A-Z]\d$/i.test(postalValue);
        const hasCanadianProvince = Boolean(marketRegion && canadianProvinceRegulators[marketRegion]);
        const hasCanadianCarrier = /intact|aviva canada|wawanesa|northbridge|definity|economical|lloyd|chubb canada|zurich canada|cna canada|co-operators|gore mutual|heartland/.test(carrierSignal);
        const isCanadaMarket =
         rawCountry.toLowerCase().includes("canada") ||
         rawCurrency === "CAD" ||
         hasCanadianProvince ||
         hasCanadianPostalCode ||
         hasCanadianCarrier;

        // LOSSQ_DASHBOARD_US_MARKET_INFERENCE_V1
        const usPolicySignal = /\b(GL|WC|BOP|UMB|CARGO|AUTO|PROP|IM)-\d{4}-/i.test(
         JSON.stringify(displayProfile?.policies || displayProfile?.policy_schedule || displayProfile?.policySchedule || displayProfile?.policy_number || "")
        );
        const isUnitedStatesMarket =
         !isCanadaMarket &&
         (
          rawCountry.toLowerCase().includes("united states") ||
          ["us", "usa"].includes(rawCountry.toLowerCase()) ||
          rawCurrency === "USD" ||
          upperMarketText(displayProfile?.market_date_format || displayProfile?.marketDateFormat || displayProfile?.date_format || displayProfile?.effective_date_format) === "MM/DD/YYYY" ||
          usPolicySignal
         );

        const marketCountry = rawCountry && rawCountry.toLowerCase() !== "auto-detect"
         ? rawCountry
         : isCanadaMarket
          ? "Canada"
          : isUnitedStatesMarket
           ? "United States"
           : "Auto-detect";

        const marketCurrency =
         rawCurrency ||
         (isCanadaMarket ? "CAD" : isUnitedStatesMarket ? "USD" : "");

        const marketDateFormat =
         displayProfile?.market_date_format ||
         displayProfile?.marketDateFormat ||
         regionContext?.date_format ||
         regionContext?.dateFormat ||
         narrativeContext?.date_format ||
         narrativeContext?.dateFormat ||
         (isCanadaMarket ? "YYYY/DD/MM" : "MM/DD/YYYY");

        const marketRegulator =
         displayProfile?.market_regulator ||
         displayProfile?.marketRegulator ||
         regionContext?.regulator ||
         narrativeContext?.regulator ||
         (isCanadaMarket ? canadianProvinceRegulators[marketRegion] : "") ||
         "";

        // LOSSQ_FRONTEND_MARKET_SCOPED_CONTEXT_DISPLAY_CALL_V1
        const marketRegionDisplay = isCanadaMarket
         ? lossqFrontendCanadaRegionForMarketV1(
          marketRegion,
          displayProfile,
          marketContext,
          policySchedule,
          claims
         )
         : marketRegion;

        const marketRegulatorDisplay = isCanadaMarket
         ? lossqFrontendCanadaRegulatorForMarketV1(marketRegulator, marketRegionDisplay)
         : marketRegulator;

        const rawLanguage = cleanMarketText(
         displayProfile?.market_language ||
          displayProfile?.marketLanguage ||
          marketContext?.language ||
          narrativeContext?.language ||
          storedMarketText("lossq_language_output_mode") ||
          "english"
        );

        const marketLanguageOutput = languageOutputLabel(
         storedMarketText("lossq_language_output_mode") || rawLanguage || "english"
        );

        const agencyLicenseNumber = cleanMarketText(
         displayProfile?.agency_license_number ||
          displayProfile?.agencyLicenseNumber ||
          displayProfile?.license_number ||
          displayProfile?.licenseNumber ||
          storedMarketText("lossq_agency_license_number")
        );

        const geographyLabel = isCanadaMarket ? "State / Province" : "State";
        const postalLabel = isCanadaMarket ? "Postal Code" : "ZIP Code";

        return (
         <section className="glass-panel border border-blue-400/20 bg-blue-500/5 p-5 md:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
           <div>
             <p className="text-xs uppercase tracking-[0.25em] text-blue-300">{dashboardText.marketContext}</p>
            <h2 className="mt-2 text-xl font-bold text-white">
             {marketCountry || "Review Required"}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
             LossQ uses this market context to adjust geography labels, currency, date format, carrier terminology, exposure inputs, regulatory language, and narrative wording for this account.
            </p>
           </div>
           <button
            type="button"
            onClick={() => router.push("/settings")}
            className="rounded-xl border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-sm font-bold text-blue-100 hover:bg-blue-500/20"
           >
             {dashboardText.reviewLanguage}
           </button>
          </div>

          {/* LOSSQ_MARKET_CONTEXT_FIXED_VALUE_ALIGNMENT_V3 */}
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-7">
           <div className="grid min-h-[6.5rem] grid-rows-[2.75rem_1fr] rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.25em] leading-4 text-blue-300">Country / Market</p>
            <p className="self-start text-base font-bold leading-5 text-white">{marketCountry || "-"}</p>
           </div>

           <div className="grid min-h-[6.5rem] grid-rows-[2.75rem_1fr] rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.25em] leading-4 text-blue-300">{geographyLabel}</p>
            <p className="self-start text-base font-bold leading-5 text-white">{marketRegionDisplay || "-"}</p>
           </div>

           <div className="grid min-h-[6.5rem] grid-rows-[2.75rem_1fr] rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.25em] leading-4 text-blue-300">Currency</p>
            <p className="self-start text-base font-bold leading-5 text-white">{marketCurrency || "-"}</p>
           </div>

           <div className="grid min-h-[6.5rem] grid-rows-[2.75rem_1fr] rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.25em] leading-4 text-blue-300">Date Format</p>
            <p className="self-start text-base font-bold leading-5 text-white">{marketDateFormat || "-"}</p>
           </div>

           <div className="grid min-h-[6.5rem] grid-rows-[2.75rem_1fr] rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.25em] leading-4 text-blue-300">Regulator</p>
            <p className="self-start text-base font-bold leading-5 text-white">{marketRegulatorDisplay || "-"}</p>
           </div>

           <div className="grid min-h-[6.5rem] grid-rows-[2.75rem_1fr] rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
             <p className="text-xs uppercase tracking-[0.25em] leading-4 text-blue-300">{dashboardText.outputLanguage}</p>
             <p className="self-start text-base font-bold leading-5 text-white">{dashboardLanguageLabel || marketLanguageOutput || "-"}</p>
           </div>

           <div className="grid min-h-[6.5rem] grid-rows-[2.75rem_1fr] rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.25em] leading-4 text-blue-300">License Number</p>
            <p className="self-start text-base font-bold leading-5 text-white">{agencyLicenseNumber || "-"}</p>
           </div>
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-500">
           Current labels: {geographyLabel} / {postalLabel}. Market context is pulled from company setup, saved profile fields, and uploaded account data.
          </p>
         </section>
        );
       })()}

<section className="glass-panel p-6 md:p-8">
        <h2 className="text-2xl md:text-3xl font-bold mb-4">Account Snapshot</h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <ProfileDetail label="Insured" value={displayProfile?.business_name || "-"} />
         <ProfileDetail label="Writing Carrier" value={lossqFrontendUploadedWritingCarrierV2(
          displayProfile,
          profile,
          { document_writing_carrier: lossqFrontendCarrierFromPoliciesV2(policySchedule) }
         ) || "-"} />
         <ProfileDetail label="Carrier" value={lossqFrontendUploadedWritingCarrierV2(
          displayProfile,
          profile,
          { document_writing_carrier: lossqFrontendCarrierFromPoliciesV2(policySchedule) }
         ) || "-"} />
         <ProfileDetail
          label="Account Number"
          value={lossqResolvedAccountNumberForDisplay(
           displayProfile,
           profile,
          ) || "-"}
         />
         <ProfileDetail
          label="Producing Agency"
          value={lossqProducingAgencyFromObject({
           // LOSSQ_DASHBOARD_PRODUCING_AGENCY_FROM_SETTINGS_V1
           // Prefer the uploaded producing agency; company settings are fallback only.
          ...(profile || {}),
          ...(displayProfile || {}),
           dashboardIdentity,
           billingStatus,
           organization:
            dashboardIdentity?.organization ||
            billingStatus?.organization ||
            dashboardIdentity?.agency_profile ||
            {},
           company_profile:
            dashboardIdentity?.organization ||
            billingStatus?.organization ||
            dashboardIdentity?.company_profile ||
            dashboardIdentity?.agency_profile ||
            {},
           agency_profile:
            dashboardIdentity?.organization ||
            billingStatus?.organization ||
            dashboardIdentity?.agency_profile ||
            {},
           agency_name:
            displayProfile?.producing_agency ||
            displayProfile?.agency_name ||
            profile?.producing_agency ||
            profile?.agency_name ||
            dashboardIdentity?.organization?.agency_name ||
            dashboardIdentity?.organization?.company_name ||
            dashboardIdentity?.organization?.organization_name ||
            dashboardIdentity?.organization?.name ||
            dashboardIdentity?.agency_profile?.agency_name ||
            dashboardIdentity?.company_profile?.agency_name ||
            billingStatus?.organization?.agency_name ||
            billingStatus?.organization?.company_name ||
            billingStatus?.organization?.organization_name ||
            billingStatus?.organization?.name ||
            "",
          })}
         />
         <ProfileDetail label="Main Policy" value={mainPolicyNumber || "-"} />
         <ProfileDetail label="Effective Date" value={lossqFrontendDateForMarketV1(lossqFirstPolicyEffectiveDate(policySchedule) || lossqEffectiveDateFromObject(displayProfile), displayProfile, policySchedule, claims) || "Not set"} />
         <ProfileDetail label="Expiration Date" value={lossqFrontendDateForMarketV1(lossqFirstPolicyExpirationDate(policySchedule) || lossqExpirationDateFromObject(displayProfile), displayProfile, policySchedule, claims) || "Not set"} />
         <ProfileDetail label="Evaluation Date" value={lossqFrontendDateForMarketV1(getBestEvaluationDate(displayProfile) || lossqAnyEvaluationDate(displayProfile) || lossqFirstPolicyEvaluationDate(policySchedule), displayProfile, policySchedule, claims) || "Not set"} />
        </div>

        <EvaluationDateAlertBadge profileLike={displayProfile} policyRows={policySchedule} />



        {policySchedule.length > 0 && (
         <div className="mt-8 rounded-3xl border border-white/10 bg-slate-950/50 p-5">
          <div className="mb-4">
           <p className="text-xs uppercase tracking-[0.25em] text-blue-300">
            Policies on Account
           </p>
           <h3 className="mt-2 text-xl font-bold text-white">Policy Schedule</h3>
           <p className="mt-1 text-sm text-slate-400">
            Policy Number, Line / Coverage, policy period, claim count, and total incurred.
           </p>
          </div>

          <div className="overflow-x-auto">
           <table className="w-full min-w-[840px] text-sm">
            <thead>
             <tr className="border-b border-white/10 text-left text-slate-300">
              <th className="py-3 pr-4">Policy Type / Coverage</th>
              <th className="py-3 pr-4">Policy Number</th>
              {/* LOSSQ_REMOVE_DUPLICATE_WRITING_CARRIER_COLUMN_V1 */}
              <th className="py-3 pr-4">Carrier</th>
              <th className="py-3 pr-4">Effective</th>
              <th className="py-3 pr-4">Expiration</th>
              <th className="py-3 pr-4">Claims</th>
              <th className="py-3 pr-4">Total Incurred</th>
             </tr>
            </thead>

            <tbody>
             {lossqOverviewPolicyScheduleRows(policySchedule).map((policy: any, index: number) => {
              // LOSSQ_POLICY_SCHEDULE_TABLE_CLEAN_RENDER_V1
              const policyNumber = normalizePolicyNumber(policy?.policy_number);
              const stats = scheduleClaimStats[policyNumber];

              const rowCarrier = cleanScheduleCarrier(
               policy?.carrier || policy?.carrier_name,
               displayProfile?.carrier_name || displayProfile?.writing_carrier
              );

              const rowEffectiveDate =
               lossqFrontendDateForMarketV1(
                lossqAnyEffectiveDate(policy) ||
                 lossqAnyEffectiveDate(displayProfile) ||
                 lossqAnyEffectiveDate(profile) ||
                 lossqFirstPolicyEffectiveDate(policySchedule),
                displayProfile,
                policySchedule,
                claims
               ) || "-";

              const rowExpirationDate =
               lossqFrontendDateForMarketV1(
                lossqAnyExpirationDate(policy) ||
                 lossqAnyExpirationDate(displayProfile) ||
                 lossqAnyExpirationDate(profile) ||
                 lossqFirstPolicyExpirationDate(policySchedule),
                displayProfile,
                policySchedule,
                claims
               ) || "-";

              return (
               <tr
                key={policy?.policy_number || index}
                className="border-b border-white/10"
               >
                <td className="py-3 pr-4 text-white">
                 {lossqLineOfBusinessFromObject(policy)}
                </td>
                <td className="py-3 pr-4 font-semibold text-blue-200">
                 {lossqPolicyNumberFromObject(policy)}
                </td>
                <td className="py-3 pr-4">{rowCarrier}</td>
                <td className="py-3 pr-4">{rowEffectiveDate}</td>
                <td className="py-3 pr-4">{rowExpirationDate}</td>
                <td className="py-3 pr-4">
                 {stats?.count ?? policy?.claim_count ?? 0}
                </td>
                <td className="py-3 pr-4">
                 ${Number(stats?.totalIncurred ?? policy?.total_incurred ?? 0).toLocaleString()}
                </td>
               </tr>
              );
             })}
            </tbody>
           </table>
          </div>
         </div>
        )}
       </section>

       {/* LOSSQ_HIDE_DUPLICATE_POLICY_LINES_COVERAGE_SCHEDULE_FIXED_V2 */}

      </>
     )}


     {activeTool === "profiles" && (
      <>
       <section className="glass-panel p-6 md:p-8 mb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
         <div className="flex-1">
          <h2 className="text-2xl md:text-3xl font-bold">Carrier Profile Workspace</h2>
          <p className="text-slate-400 mt-2">
           Select a saved carrier profile or create a new company profile.
          </p>

          <div className="mt-6 max-w-2xl">
           <label className="block text-sm text-blue-200 mb-2">
            Saved Carrier Profiles
           </label>

           <select
            value={profile?.policy_number || ""}
            onChange={(e) => selectAccount(e.target.value)}
            className="w-full rounded-2xl bg-slate-950/70 border border-white/10 px-4 py-4 text-white outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20"
           >
            <option value="">Select saved profile...</option>
            {profiles.map((item) => (
             <option key={item.id || item.policy_number} value={item.policy_number}>
              {(getAccountDisplayName(item) || "Unnamed Business") +
               " - " +
               (item.policy_number || "No Policy Number")}
             </option>
            ))}
           </select>
          </div>
         </div>

         <div className="flex flex-wrap gap-3">
          <button onClick={newBlankProfile} className="btn-secondary">
           New Company Profile
          </button>

          {profile?.policy_number && (
           <button
            type="button"
            onClick={() => deleteProfile(profile)}
            className="btn-danger"
           >
            Delete Profile
           </button>
          )}
         </div>
        </div>
       </section>

       <section className="glass-panel p-6 md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
         <h2 className="text-2xl md:text-3xl font-bold">Carrier Account Profile</h2>

         <div className="flex gap-3">
          <button onClick={lookupPolicy} className="btn-secondary">Lookup</button>
          <button onClick={saveProfile} className="btn-success">Save Profile</button>
         </div>
        </div>

        {/* LOSSQ_EXPOSURE_INPUT_DISPLAY_MERGE_V1 */}
       {(() => {
        const exposureProfile: any = {
        ...(profile || {}),
        ...(displayProfile || {}),
        };

        const exposureValue = (field: string) =>
         exposureProfile?.[field] ||
         profile?.[field] ||
         displayProfile?.[field] ||
         "";

        return null;
       })()}

       <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
         <Input label="Insured" value={profile?.business_name || ""} onChange={(v) => setProfile({...profile, business_name: v })} />
         <Input label="Writing Carrier" value={profile?.carrier_name || ""} onChange={(v) => setProfile({...profile, carrier_name: v })} />
         <Input label="Producing Agency" value={profile?.agency_name || ""} onChange={(v) => setProfile({...profile, agency_name: v })} />
         <Input label="Policy Number" value={profile?.policy_number || ""} onChange={(v) => setProfile({...profile, policy_number: v })} />
         <Input label="Effective Date" value={profile?.effective_date || ""} onChange={(v) => setProfile({...profile, effective_date: v })} />
         <Input label="Expiration Date" value={profile?.expiration_date || ""} onChange={(v) => setProfile({...profile, expiration_date: v })} />
         <Input label="Evaluation Date" value={getBestEvaluationDate(profile) || lossqAnyEvaluationDate(displayProfile) || lossqFirstPolicyEvaluationDate(policySchedule) || ""} onChange={(v) => setProfile({...profile, evaluation_date: v })} />
        </div>
       </section>
      </>
     )}


     {activeTool === "exposure-inputs" && (
      <section className="glass-panel p-6 md:p-8">
       <p className="text-sm uppercase tracking-[0.25em] text-green-300 mb-3">
        Universal Forecast Inputs
       </p>

       <h2 className="text-2xl md:text-3xl font-bold mb-4">
        Manual Premium & Exposure Inputs
       </h2>

       <p className="text-slate-400 mb-8 max-w-4xl">
        LossQ auto-fills premium, exposure, limits, class, and underwriting data from the selected loss run when available. You can manually edit any field, and manual edits override auto-filled values.
       </p>

       <div className="rounded-3xl border border-blue-400/20 bg-blue-500/10 p-5 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <ProfileDetail label="Account" value={displayProfile?.business_name || profile?.business_name || "-"} />
         <ProfileDetail label="Main Policy" value={displayProfile?.policy_number || profile?.policy_number || "-"} />
         <ProfileDetail
          label="Account Number"
          value={lossqResolvedAccountNumberForDisplay(
           displayProfile,
           profile,
          ) || "-"}
         />
         <ProfileDetail label="Carrier" value={displayProfile?.carrier_name || profile?.carrier_name || "-"} />
         <ProfileDetail label="Detected Lines" value={policySchedule.length > 0 ? `${policySchedule.length} line(s)` : "Manual Input"} />
        </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {exposureInputWithReset("current_premium", "Current Premium")}
        {exposureInputWithReset("expiring_premium", "Expiring Premium")}
        {exposureInputWithReset("target_renewal_premium", "Target Renewal Premium")}

        <Input label="Primary Line of Business" value={displayProfile?.line_of_business || profile?.line_of_business || deriveExposureInputsFromPolicyRows(profile)?.line_of_business || ""} onChange={(v) => setProfile({...profile, line_of_business: v })} />
        <Input label="State / Province" value={displayProfile?.state || profile?.state || deriveExposureInputsFromPolicyRows(profile)?.state || ""} onChange={(v) => setProfile({...profile, state: v })} />
        <Input label="Class Code(s)" value={profile?.class_code || editableProfileValue("class_codes")} onChange={(v) => setProfile({...profile, class_code: v, class_codes: v })} />

        <Input label="Policy Limits" value={lossqPolicyLimitsDisplayValueV1(safePolicyLimitsValue(), displayProfile, profile, policySchedule)} onChange={(v) => setProfile({ ...profile, limits: v, coverage_limit: v, policy_limits: v, policyLimits: v })} />
        {exposureInputWithReset("deductible", "Deductible")}
        {exposureInputWithReset("retention", "Retention / SIR")}

        {exposureInputWithReset("payroll", "Payroll")}
        {exposureInputWithReset("revenue", "Revenue / Sales")}
        {exposureInputWithReset("receipts", "Receipts")}

        {exposureInputWithReset("employee_count", "Employee Count")}


        {/* LOSSQ_FRONTEND_PHYSICIAN_EXPOSURE_INPUT_BOX_V1 */}


        {exposureInputWithReset("physician_count", "Physician Count", lossqPhysicianCountDisplayValueV1(displayProfile, profile, policySchedule))}
        {/* LOSSQ_AUTO_EXPOSURE_VEHICLE_DETAIL_FIELDS_V1 */}
        {exposureInputWithReset("vehicle_count", "Vehicle Count")}
        <Input label="Vehicle Make" value={displayProfile?.vehicle_make || profile?.vehicle_make || deriveExposureInputsFromPolicyRows(profile)?.vehicle_make || ""} onChange={(v) => setProfile({...profile, vehicle_make: v })} />
        <Input label="Vehicle Model" value={displayProfile?.vehicle_model || profile?.vehicle_model || deriveExposureInputsFromPolicyRows(profile)?.vehicle_model || ""} onChange={(v) => setProfile({...profile, vehicle_model: v })} />
        <Input label="VIN" value={displayProfile?.vehicle_vin || profile?.vehicle_vin || deriveExposureInputsFromPolicyRows(profile)?.vehicle_vin || ""} onChange={(v) => setProfile({...profile, vehicle_vin: v })} />
        <Input label="Vehicle Value" value={displayProfile?.vehicle_value || profile?.vehicle_value || deriveExposureInputsFromPolicyRows(profile)?.vehicle_value || ""} onChange={(v) => setProfile({...profile, vehicle_value: v })} />

        {exposureInputWithReset("driver_count", "Driver Count")}

        {exposureInputWithReset("property_tiv", "Property TIV")}
        {exposureInputWithReset("building_value", "Building Value")}
        {exposureInputWithReset("contents_value", "Contents Value")}

        {exposureInputWithReset("square_footage", "Square Footage")}
        {exposureInputWithReset("location_count", "Location Count", editableProfileValue("location_count"))}
        {exposureInputWithReset("liquor_sales", "Liquor Sales", editableProfileValue("liquor_sales"))}
        {exposureInputWithReset("unit_count", "Unit Count")}

        {exposureInputWithReset("cargo_limit", "Cargo Limit")}
        {exposureInputWithReset("umbrella_limit", "Umbrella / Excess Limit")}
        {exposureInputWithReset("experience_mod", "Experience Mod")}

        {exposureInputWithReset("exposure_change_percent", "Exposure Change %")}
        {exposureInputWithReset("cyber_revenue", "Cyber Revenue")}
        {exposureInputWithReset("professional_revenue", "Professional Revenue")}
       </div>

       <div className="mt-6">
        <label className="block text-sm text-blue-200 mb-2">
         Notes / Underwriter Comments
        </label>
        <textarea
         value={editableProfileValue("underwriter_notes")}
         onChange={(e) => setProfile({...profile, underwriter_notes: e.target.value })}
         className="w-full min-h-[150px] rounded-2xl bg-slate-950/70 border border-white/10 px-4 py-4 text-white outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20"
         placeholder="Enter exposure assumptions, underwriting notes, class details, loss control updates, or renewal pricing assumptions..."
        />
       </div>


       {/* LOSSQ_EXPOSURE_VEHICLE_SCHEDULE_UNDER_NOTES_V1 */}
       <div className="mt-6 rounded-2xl border border-blue-400/20 bg-blue-500/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
         <div>
          <p className="text-sm font-bold text-white">Scheduled Vehicles</p>
          <p className="mt-1 text-xs text-slate-400">
           Use this section when the account has more than one vehicle. Add one vehicle per line.
          </p>
         </div>
         <span className="rounded-full border border-blue-300/30 bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-100">
          Multiple Vehicles
         </span>
        </div>

        <textarea
         value={displayProfile?.vehicle_schedule || displayProfile?.vehicleSchedule || profile?.vehicle_schedule || profile?.vehicleSchedule || deriveExposureInputsFromPolicyRows(profile)?.vehicle_schedule || ""}
         onChange={(event) => setProfile({ ...profile, vehicle_schedule: event.target.value, vehicleSchedule: event.target.value })}
         placeholder={"Example:\n2022 Ford Transit | VIN 1FTYE1CM2NKA00001 | Value $42,000\n2021 Freightliner M2 | VIN 1FVACWFC1MHM00002 | Value $78,500"}
         rows={5}
         className="mt-4 w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-sm font-semibold text-white outline-none transition placeholder:text-slate-600 focus:border-blue-300/70 focus:bg-black/35"
        />
       </div>

       <div className="mt-8 flex flex-wrap gap-4">
        <button
         type="button"
         onClick={autoFillExposureInputsFromUpload}
         className="btn-primary"
        >
         Auto-Fill From Loss Run
        </button>

        {/* LOSSQ_EXPOSURE_AUTOFILL_BUTTON_V1 */}
        <button onClick={saveExposureInputs} className="btn-success">
         Save Exposure Inputs
        </button>
        <button onClick={() => changeActiveTool("premium-forecast")} className="btn-purple">
         Open Premium Forecast
        </button>
       </div>
      </section>
     )}

     {activeTool === "upload" && (
      <section className="glass-panel p-6 md:p-8">
       <h2 className="text-2xl md:text-3xl font-bold mb-5">Upload & Report Center</h2>

       <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4 items-stretch sm:items-center">
        {/* LOSSQ_UPLOAD_ACCEPTED_DOCUMENTS_GUIDANCE_V1 */}
        <div className="mb-5 rounded-2xl border border-blue-400/20 bg-blue-500/10 p-5 text-sm text-slate-200">
         <div className="mb-3 flex items-center gap-2">
          <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-blue-200">
           Accepted Documents
          </span>
          <span className="text-xs text-slate-400">
           LossQ reads common commercial insurance loss-run formats.
          </span>
         </div>
         <div className="grid gap-4 md:grid-cols-3">
          <div>
           <p className="font-bold text-white">File types</p>
           <p className="mt-1 leading-6 text-slate-300">
            PDF, Excel, and CSV files: .pdf, .xlsx, .xls, .csv
           </p>
          </div>
          <div>
           <p className="font-bold text-white">Document types</p>
           <p className="mt-1 leading-6 text-slate-300">
            Carrier loss runs, broker worksheets, claim-detail worksheets, policy schedules, and no-loss / no-claim loss runs.
           </p>
          </div>
          <div>
           <p className="font-bold text-white">Best results include</p>
           <p className="mt-1 leading-6 text-slate-300">
            Named insured, carrier, policy number, policy dates, claim number, line of business, claim status, paid, reserve, and total incurred.
           </p>
          </div>
         </div>
        </div>

        <input
         type="file"
         multiple
         accept=".pdf,.xlsx,.csv"
         onChange={(e) => setFiles(e.target.files)}
         className="text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-blue-600 file:px-4 file:py-3 file:text-white file:font-semibold"
        />

        <button onClick={uploadFiles} disabled={isUploading} className="btn-primary" style={{opacity: isUploading ? 0.5 : 1, cursor: isUploading ? 'not-allowed' : 'pointer'}}>{isUploading ? "Uploading..." : "Upload & Analyze"}</button>
        <button onClick={exportCarrierLossRun} className="btn-success">Export Carrier Loss Run</button>
        <button onClick={exportExecutiveReport} className="btn-success">Export Executive Report</button>
        <button onClick={generateCarrierPacket} className="btn-purple">Generate Carrier Packet</button>
        <a href="/review" className="btn-secondary">Review Extraction</a>
        <a href="/carrier-workspace" className="btn-purple">Carrier Workspace</a>
       </div>
      </section>
     )}


     {activeTool === "renewal-risk" && (
      <section className="space-y-6">
       {/* LOSSQ_MODERN_RENEWAL_RISK_OVERVIEW_V1 */}
       <div className="glass-panel overflow-hidden p-6 md:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
         <div>
          <p className="text-xs uppercase tracking-[0.3em] text-blue-300">
           Renewal Risk Intelligence
          </p>
          <h2 className="mt-3 text-3xl font-black text-white">
           Renewal overview, carrier concerns, and broker strategy
          </h2>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-300">
           LossQ turns the selected account's claims, reserves, exposure inputs, and policy schedule into a renewal-focused underwriting view. This tab should be the single place for account positioning instead of a separate humanized narrative section.
          </p>
         </div>

         <div className="rounded-3xl border border-white/10 bg-slate-950/70 px-8 py-6 text-center shadow-xl shadow-blue-950/30">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Renewal Score</p>
          <div className="mt-2 text-5xl font-black text-white">
           {effectiveSummary?.renewal_score ?? localRenewalScore ?? "-"}
          </div>
          <p className="mt-2 text-sm font-semibold text-blue-200">
           {effectiveSummary?.renewal_risk_level ||
            effectiveSummary?.risk_level ||
            localRenewalRiskLevel ||
            "Needs Review"}
          </p>
         </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-4">
         <MetricCard
          title="Claims Reviewed"
          value={String(visibleClaims.length || claims.length || 0)}
         />
         <MetricCard title="Open Claims" value={openClaimsDisplay} />
         <MetricCard title="Total Incurred" value={totalIncurredDisplay} />
         <MetricCard
          title="Estimated Renewal Probability"
          value={
           effectiveDecision?.renewal_probability != null
            ? `${effectiveDecision.renewal_probability}%`
            : "-"
          }
         />
        </div>

        <div className="mt-6 rounded-3xl border border-blue-400/20 bg-blue-500/10 p-5">
         <p className="text-xs uppercase tracking-[0.25em] text-blue-300">
          How to read these numbers
         </p>
         <p className="mt-2 text-sm leading-6 text-slate-200">
          Renewal Score and Renewal Probability are related, but they are not the same metric. Renewal Score reflects the account's underwriting risk quality. Estimated Renewal Probability reflects the likelihood of renewal or market acceptance based on the underwriting profile.
         </p>
         <p className="mt-2 text-sm leading-6 text-slate-300">
          Pricing guidance shown in Renewal Risk should align with Premium Forecast. {lossqPremiumForecastAlignmentText(effectivePremiumForecast) || "Premium Forecast will become the pricing source of truth once current premium or exposure inputs are available."}
         </p>
        </div>
       </div>

       <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <TextCard
         title="Executive Renewal Overview"
         text={lossqRenewalOverviewAlignedWithPremium(effectiveSummary, effectivePremiumForecast)}
        />

        <TextCard
         title="Broker Strategy"
         text={
          effectiveSummary?.broker_recommendation ||
          effectiveSummary?.recommendation ||
          "Prepare updated loss runs, explain open claims, confirm reserves, document corrective actions, and include a clear broker narrative before approaching renewal markets."
         }
        />
       </div>

       <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <ListCard
         title="What Is Driving the Score"
         items={
          Array.isArray(effectiveSummary?.renewal_drivers) &&
          effectiveSummary.renewal_drivers.length
           ? effectiveSummary.renewal_drivers
           : Array.isArray(effectiveSummary?.recommended_actions) &&
             effectiveSummary.recommended_actions.length
           ? effectiveSummary.recommended_actions
           : ["Claims, open reserves, severity, frequency, and policy mix will drive the renewal view once risk data is generated."]
         }
         color="blue"
        />

        <ListCard
         title="What Carriers May Question"
         items={
          Array.isArray(effectiveSummary?.carrier_concerns) &&
          effectiveSummary.carrier_concerns.length
           ? effectiveSummary.carrier_concerns
           : Array.isArray(effectiveSummary?.missing_items) &&
             effectiveSummary.missing_items.length
           ? effectiveSummary.missing_items
           : ["Carrier questions will focus on open claim status, reserve adequacy, large losses, claim trends, and corrective-action documentation."]
         }
         color="red"
        />

        <ListCard
         title="Submission Action Plan"
         items={
          Array.isArray(effectiveSummary?.submission_actions) &&
          effectiveSummary.submission_actions.length
           ? effectiveSummary.submission_actions
           : Array.isArray(effectiveSummary?.recommended_actions) &&
             effectiveSummary.recommended_actions.length
           ? effectiveSummary.recommended_actions
           : [
              "Verify open claim status and reserve position.",
              "Document corrective actions for the largest and most recent losses.",
              "Prepare a concise broker narrative before sending to carriers.",
             ]
         }
         color="purple"
        />
       </div>


       <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ListCard
         title="Questions to Ask the Insured"
         items={lossqQuestionsToAskInsured(
          displayProfile || profile || {},
          visibleClaims.length ? visibleClaims : claims || [],
          policySchedule || []
         )}
         color="blue"
        />

        <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-5">
         <div className="flex flex-col gap-2">
          <p className="text-xs uppercase tracking-[0.25em] text-blue-300">
           Broker / Underwriter Notes
          </p>
          <h3 className="text-xl font-bold text-white">Notes from the insured conversation</h3>
          <p className="text-sm leading-6 text-slate-400">
           Use this section to capture answers, follow-up items, reserve updates, corrective actions, and carrier positioning notes.
          </p>
         </div>

         <textarea
          className="mt-4 min-h-[190px] w-full rounded-2xl border border-white/10 bg-black/30 p-4 text-sm leading-6 text-slate-100 placeholder:text-slate-500 focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-400/30"
          placeholder="Example: Insured confirmed driver training was updated after the auto loss. Open WC claim reserve reduced after latest adjuster review. Need updated COIs for subcontractors before submission."
          defaultValue={
           typeof window !== "undefined"
            ? localStorage.getItem(lossqRenewalRiskNotesCacheKey(displayProfile || profile || {})) || ""
            : ""
          }
          onChange={(event) => {
           if (typeof window === "undefined") return;
           localStorage.setItem(
            lossqRenewalRiskNotesCacheKey(displayProfile || profile || {}),
            event.target.value
           );
          }}
         />

         <p className="mt-3 text-xs text-slate-500">
          Notes save in this browser for the selected account. They are not sent to carriers automatically.
         </p>
        </div>
       </div>

       {/* LOSSQ_EXPOSURE_VEHICLE_SCHEDULE_BOTTOM_V2 */}

       {/* LOSSQ_EXPOSURE_VEHICLE_SCHEDULE_BOTTOM_V1 */}

       {Array.isArray(effectiveSummary?.exposure_drivers) &&
        effectiveSummary.exposure_drivers.length > 0 && (
         <div>
          <ListCard
           title="Exposure Inputs Used"
           items={effectiveSummary.exposure_drivers}
           color="purple"
          />
         </div>
        )}

       <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <TextCard
         title="Carrier-Ready Positioning"
         text={
          effectiveSummary?.carrier_narrative ||
          effectiveSummary?.client_narrative ||
          effectiveSummary?.market_positioning ||
          "Carrier-ready positioning will appear after LossQ has enough claim, exposure, and renewal risk data to explain the account."
         }
        />

        <TextCard
         title="Human Review Notes"
         text={
          "Review the renewal overview before sending it to a carrier. Confirm claim status, reserve accuracy, policy details, exposure inputs, and corrective actions. LossQ should prepare the work, but the broker or underwriter should control the final message."
         }
        />
       </div>
      </section>
     )}

     {activeTool === "decision" && (
      <section className="glass-panel p-6 md:p-8">
       <p className="text-sm uppercase tracking-[0.25em] text-purple-300 mb-3">
        Underwriter Decision Engine
       </p>

       <h2 className="text-2xl md:text-3xl font-bold mb-6">
        Carrier Placement Intelligence
       </h2>

       <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
        <MetricCard title="Renewal Probability" value={effectiveDecision?.renewal_probability != null ? `${effectiveDecision.renewal_probability}%` : "-"} />
        <MetricCard title="Premium Impact" value={effectiveDecision?.expected_premium_impact || "-"} />
        <MetricCard title="Carrier Appetite" value={effectiveDecision?.carrier_appetite || "-"} />
        <MetricCard title="Marketability Score" value={effectiveDecision?.marketability_score != null ? `${effectiveDecision.marketability_score}/100` : "-"} />
       </div>

       <TextCard title="Submission Readiness" text={effectiveDecision?.submission_readiness || "No submission readiness available yet."} />

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <ListCard title="Underwriting Concerns" items={effectiveDecision?.underwriting_concerns || ["No underwriting concerns available."]} color="red" />
        <ListCard title="Best Market Types" items={effectiveDecision?.best_market_types || ["No market recommendation available."]} color="purple" />
       </div>

       <div className="mt-6">
        <TextCard title="Underwriter Decision Summary" text={effectiveDecision?.underwriter_decision_summary || "No decision summary available yet."} />
       </div>
      </section>
     )}

     {activeTool === "carrier-appetite" && (() => {
 let appetiteProfile: any = {};
 if (displayProfile && typeof displayProfile === "object") {
  appetiteProfile = displayProfile;
 } else if (profile && typeof profile === "object") {
  appetiteProfile = profile;
 }

 let appetiteClaims: any[] = [];
 if (Array.isArray(visibleClaims) && visibleClaims.length > 0) {
  appetiteClaims = visibleClaims;
 } else if (Array.isArray(claims)) {
  appetiteClaims = claims;
 }

 let appetitePolicies: any[] = [];
 if (Array.isArray(policySchedule)) {
  appetitePolicies = policySchedule;
 }

 const hasCarrierAppetiteProfile = lossqCarrierAppetiteHasUsableProfile(
  appetiteProfile,
  appetiteClaims,
  appetitePolicies
 );

 if (!hasCarrierAppetiteProfile) {
  return (
   <section className="glass-panel p-6 md:p-8">
    <p className="text-sm uppercase tracking-[0.25em] text-blue-300 mb-3">
     Carrier Appetite Engine
    </p>

    <h2 className="text-2xl md:text-3xl font-bold mb-4">
     Market Appetite Strategy
    </h2>

    <div className="rounded-3xl border border-blue-400/20 bg-blue-500/10 p-6">
     <h3 className="text-xl font-black text-white mb-3">
      Upload or select an account first.
     </h3>

     <p className="text-slate-300 leading-7">
      Carrier Appetite is intentionally blank until LossQ has an actual profile, policy schedule, or validated claim data. This prevents generic market recommendations from appearing before the account is ready.
     </p>
    </div>
   </section>
  );
 }

 return (
  <section className="glass-panel p-6 md:p-8">
   <p className="text-sm uppercase tracking-[0.25em] text-blue-300 mb-3">
    Carrier Appetite Engine
   </p>

   <h2 className="text-2xl md:text-3xl font-bold mb-4">
    Humanized Market Appetite Strategy
   </h2>

   <p className="text-slate-400 mb-6 max-w-4xl">
    This tab explains how the account may be received by the market. It does not repeat Renewal Risk; it translates the uploaded profile, policy lines, and claims into a broker-facing carrier strategy.
   </p>

   <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
    <MetricCard title="Appetite Score" value={lossqCarrierAppetiteScoreDisplay(effectiveCarrierAppetite)} />
    <MetricCard title="Appetite Level" value={lossqCarrierAppetiteLevelDisplay(effectiveCarrierAppetite)} />
    <MetricCard title="Claims Reviewed" value={String(lossqCarrierAppetiteSafeClaims(appetiteClaims).length)} />
    <MetricCard title="Open Claims" value={String(lossqCarrierAppetiteSafeClaims(appetiteClaims).filter(lossqCarrierAppetiteOpenClaim).length)} />
   </div>

   <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <TextCard
     title="Humanized Appetite Analysis"
     text={lossqCarrierAppetiteHumanizedSummary(
      appetiteProfile,
      appetiteClaims,
      appetitePolicies,
      effectiveCarrierAppetite || {}
     )}
    />

    <TextCard
     title="Placement Strategy"
     text={lossqCarrierAppetitePlacementStrategy(
      appetiteProfile,
      appetiteClaims,
      effectiveCarrierAppetite || {}
     )}
    />
   </div>

   <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
    <ListCard
     title="Best Carrier Conversations"
     items={lossqCarrierAppetiteTargets(
      appetiteProfile,
      appetiteClaims,
      appetitePolicies,
      effectiveCarrierAppetite || {}
     )}
     color="purple"
    />

    <ListCard
     title="Likely Carrier Pushback"
     items={lossqCarrierAppetitePushback(
      appetiteClaims,
      effectiveCarrierAppetite || {}
     )}
     color="red"
    />
   </div>
  </section>
 );
})()}

     {activeTool === "submission-readiness" && (
      <section className="glass-panel p-6 md:p-8">
       <p className="text-sm uppercase tracking-[0.25em] text-green-300 mb-3">
        Submission Readiness Engine
       </p>

       <h2 className="text-2xl md:text-3xl font-bold mb-6">
        Submission Checklist & Carrier Confidence
       </h2>

       <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
        <MetricCard title="Readiness Score" value={effectiveSubmissionReadiness?.submission_readiness_score != null ? `${effectiveSubmissionReadiness.submission_readiness_score}/100` : "-"} />
        <MetricCard title="Readiness Level" value={effectiveSubmissionReadiness?.submission_readiness_level || "-"} />
        <MetricCard title="Carrier Confidence" value={effectiveSubmissionReadiness?.carrier_confidence || "-"} />
        <MetricCard title="Submission Quality" value={effectiveSubmissionReadiness?.submission_quality || "-"} />
       </div>

       <RenewalFollowUps items={effectiveSubmissionReadiness?.missing_items} />

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ListCard
         title="Missing Items"
         items={effectiveSubmissionReadiness?.missing_items || ["No missing items available."]}
         color="red"
        />

        <ListCard
         title="Required Documents"
         items={effectiveSubmissionReadiness?.required_documents || ["No required documents available."]}
         color="blue"
        />
       </div>

       <div className="mt-6">
        <ListCard
         title="Recommended Actions"
         items={effectiveSubmissionReadiness?.recommended_actions || ["No recommended actions available."]}
         color="purple"
        />
       </div>

       {/* LOSSQ_SUBMISSION_READINESS_UNDERWRITER_OUTPUTS_V1 */}
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <ListCard
         title="To Reach 100%"
         items={effectiveSubmissionReadiness?.to_reach_100 || ["No 100% readiness path available yet."]}
         color="blue"
        />

        <ListCard
         title="Claim-Level Underwriter Requirements"
         items={effectiveSubmissionReadiness?.claim_readiness_items || ["No claim-level requirements available yet."]}
         color="purple"
        />
       </div>

       <div className="mt-6">
        <ListCard
         title="Score Deductions"
         items={effectiveSubmissionReadiness?.score_deductions || ["No score deductions available yet."]}
         color="red"
        />
       </div>


       <div className="mt-6">
        <TextCard
         title="Readiness Summary"
         text={effectiveSubmissionReadiness?.readiness_summary || "No readiness summary available yet."}
        />
       </div>
      </section>
     )}

     {activeTool === "carrier-match" && (
 <section className="glass-panel p-6 md:p-8">
  <p className="text-sm uppercase tracking-[0.25em] text-purple-300 mb-3">
   Carrier Match Engine
  </p>

  <h2 className="text-2xl md:text-3xl font-bold mb-6">
   Named Carrier Matching
  </h2>

  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
   <MetricCard
    title="Recommended Carrier"
    value={effectiveCarrierMatch?.recommended_carrier || "-"}
   />
   <MetricCard
    title="Match Score"
    value={
     effectiveCarrierMatch?.recommended_score != null
      ? `${effectiveCarrierMatch.recommended_score}/100`
      : "-"
    }
   />
   <MetricCard
    title="Carriers Ranked"
    value={effectiveCarrierMatch?.top_carriers?.length || 0}
   />
  </div>

  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
   <ListCard
    title="Top Carrier Matches"
    items={
     effectiveCarrierMatch?.top_carriers?.length
      ? effectiveCarrierMatch.top_carriers.map(
        (item: any) =>
         `${item.carrier || item.carrier_name || 'Carrier'} - " ${item.match_score ?? item.recommended_score ?? item.score ?? '-'}/100 - " ${item.fit || item.appetite || 'Market fit'}`
       )
      : ["No carrier matches available yet."]
    }
    color="purple"
   />

   <ListCard
    title="Carrier Match Reasons"
    items={
     effectiveCarrierMatch?.top_carriers?.length
      ? effectiveCarrierMatch.top_carriers.map(
        (item: any) => `${item.carrier || item.carrier_name || 'Carrier'}: ${item.reason || item.match_reason || item.fit || 'Claims data supports underwriting review.'}`
       )
      : ["No carrier match reasons available yet."]
    }
    color="blue"
   />
  </div>

  <div className="mt-6">
   <TextCard
    title="Carrier Match Summary"
    text={
     effectiveCarrierMatch?.carrier_match_summary ||
     "No carrier match summary available yet."
    }
   />
  </div>
 </section>
)}

{activeTool === "premium-forecast" &&
 (() => {
  // LOSSQ_SAFE_PREMIUM_FORECAST_REBUILD_V2
  const moneyToNumber = (value: any): number => {
   if (value === null || value === undefined) return 0;
   if (typeof value === "number") return Number.isFinite(value) ? value : 0;

   const cleaned = String(value)
   .replace(/[$,]/g, "")
   .replace(/[^0-9.-]/g, "")
   .trim();

   const parsed = Number(cleaned);
   return Number.isFinite(parsed) ? parsed : 0;
  };

  const formatMoney = (value: any) =>
   `$${Number(moneyToNumber(value) || 0).toLocaleString()}`;

  const sourceProfile: any = {
  ...(profile || {}),
  ...(displayProfile || {}),
  };

  const derivedExposure: any = deriveExposureInputsFromPolicyRows(sourceProfile);

  const currentPremium =
   moneyToNumber(sourceProfile?.current_premium) ||
   moneyToNumber(derivedExposure?.current_premium) ||
   moneyToNumber(sourceProfile?.expiring_premium) ||
   moneyToNumber(derivedExposure?.expiring_premium);

  const expiringPremium =
   moneyToNumber(sourceProfile?.expiring_premium) ||
   moneyToNumber(derivedExposure?.expiring_premium);

  const targetRenewalPremium =
   moneyToNumber(sourceProfile?.target_renewal_premium) ||
   moneyToNumber(derivedExposure?.target_renewal_premium);

  const claimRows = Array.isArray(intelligenceClaims)
   ? intelligenceClaims
   : Array.isArray(visibleClaims)
   ? visibleClaims
   : [];

  const totalIncurred = claimRows.reduce((sum: number, claim: any) => {
   return sum + getClaimIncurred(claim);
  }, 0);

  const openClaimCount = claimRows.filter((claim: any) => isOpenClaimStatus(claim)).length;
  const largeLossCount = claimRows.filter((claim: any) => getClaimIncurred(claim) >= 50000).length;
  const litigationCount = claimRows.filter((claim: any) => {
   return lossqDashboardClaimAttorneyLitigationV1(claim);
  }).length;

  const hasPremiumData = currentPremium > 0;

  const claimPressurePercent =
   hasPremiumData && claimRows.length > 0
    ? Math.min(
      45,
      Math.max(
       0,
       5 +
        openClaimCount * 3 +
        largeLossCount * 5 +
        litigationCount * 7 +
        Math.round((totalIncurred / Math.max(currentPremium, 1)) * 10)
      )
     )
    : 0;

  const expectedRenewalPremium =
   targetRenewalPremium > 0
    ? targetRenewalPremium
    : hasPremiumData
    ? Math.round(currentPremium * (1 + claimPressurePercent / 100))
    : 0;

  const expectedIncrease =
   hasPremiumData && expectedRenewalPremium > 0
    ? Math.round(((expectedRenewalPremium - currentPremium) / currentPremium) * 100)
    : 0;

  const bestCase = hasPremiumData ? Math.max(0, expectedIncrease - 5) : 0;
  const worstCase = hasPremiumData ? expectedIncrease + 10 : 0;

  const confidenceScore =
   currentPremium > 0 && targetRenewalPremium > 0
    ? 92
    : currentPremium > 0 && claimRows.length > 0
    ? 84
    : currentPremium > 0
    ? 72
    : 45;

  const confidenceLabel =
   confidenceScore >= 85
    ? "Strong"
    : confidenceScore >= 70
    ? "Good"
    : "Needs Premium Data";

  const lineText =
   Array.isArray(sourceProfile?.policies) && sourceProfile.policies.length > 0
    ? sourceProfile.policies
     .map((item: any) => item?.policy_type || item?.line_of_business || item?.coverage)
     .filter(Boolean)
     .slice(0, 6)
     .join(", ")
    : sourceProfile?.line_of_business || derivedExposure?.line_of_business || "uploaded account";

  return (
   <section className="glass-panel p-6 md:p-8">
    <p className="text-sm uppercase tracking-[0.25em] text-green-300 mb-3">
     Premium Forecast Engine
    </p>

    <h2 className="text-2xl md:text-3xl font-bold mb-6">
     Renewal Premium Projection
    </h2>

    <div className="mb-8 rounded-3xl border border-blue-400/30 bg-blue-500/10 p-5">
     <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div>
       <p className="text-xs uppercase tracking-[0.25em] text-blue-300">
        Premium Accuracy Guardrail
       </p>
       <h3 className="mt-2 text-xl font-bold text-white">
        {hasPremiumData ? "File-Based Estimate" : "Premium Data Needed"}
       </h3>
       <p className="mt-2 text-sm leading-6 text-slate-300">
        {hasPremiumData
         ? `Premium forecast updated using uploaded Exposure Inputs.`
         : "Current premium was not found in the uploaded file or Exposure Inputs. Add current premium to generate a renewal dollar projection."}
       </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-950/70 px-5 py-4 text-center min-w-[170px]">
       <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
        Pricing Confidence
       </p>
       <p className="mt-2 text-2xl font-black text-blue-200">
        {confidenceLabel}
       </p>
      </div>
     </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
     <MetricCard title="Current Premium" value={hasPremiumData ? formatMoney(currentPremium) : "-"} />
     <MetricCard title="Expected Renewal" value={expectedRenewalPremium > 0 ? formatMoney(expectedRenewalPremium) : "-"} />
     <MetricCard title="Expected Increase" value={hasPremiumData ? `${expectedIncrease}%` : "-"} />
     <MetricCard title="Confidence" value={`${confidenceScore}%`} />
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
     <MetricCard title="Best Case" value={hasPremiumData ? `${bestCase}%` : "-"} />
     <MetricCard title="Likely Range" value={hasPremiumData ? `${bestCase}% to ${worstCase}%` : "-"} />
     <MetricCard title="Worst Case" value={hasPremiumData ? `${worstCase}%` : "-"} />
    </div>

    <ListCard
     title="Forecast Drivers"
     color="blue"
     items={[
      "Uploaded Exposure Inputs included in forecast.",
      `Current premium: ${hasPremiumData ? formatMoney(currentPremium) : "not provided"}.`,
      `Expiring premium: ${expiringPremium > 0 ? formatMoney(expiringPremium) : "not provided"}.`,
      `Target renewal premium: ${targetRenewalPremium > 0 ? formatMoney(targetRenewalPremium) : "not provided"}.`,
      `${claimRows.length} account-specific claim row(s) reviewed.`,
      `${openClaimCount} open claim(s).`,
      `${largeLossCount} large loss claim(s).`,
      `${litigationCount} litigation/attorney indicator(s).`,
      `Total incurred: ${formatMoney(totalIncurred)}.`,
     ]}
    />

    <div className="mt-6">
     <TextCard
      title="Forecast Summary"
      text={
       hasPremiumData
        ? "Premium forecast updated using uploaded Exposure Inputs."
        : "Add current premium in the uploaded file or Exposure Inputs to generate a premium forecast."
      }
     />
    </div>
   </section>
  );
 })()}

{activeTool === "submission-builder" && (
 <section className="glass-panel p-6 md:p-8">
  <p className="text-sm uppercase tracking-[0.25em] text-blue-300 mb-3">
   Submission Builder Engine
  </p>

  <h2 className="text-2xl md:text-3xl font-bold mb-4">
   Carrier Submission Package
  </h2>

  <p className="text-slate-400 mb-6">
   Select an active carrier profile, then generate a complete underwriting submission package for that account.
  </p>

  <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5 mb-8">
   <label className="block text-sm text-blue-200 mb-2">
    Select Account / Policy
   </label>

   <div className="flex flex-col md:flex-row gap-4">
    <select
     value={profile?.policy_number || ""}
     onChange={(e) => selectAccount(e.target.value)}
     className="flex-1 rounded-2xl bg-slate-950/70 border border-white/10 px-4 py-4 text-white outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20"
    >
     <option value="">Select active profile...</option>

     {profiles.map((item) => (
      <option key={item.id || item.policy_number} value={item.policy_number}>
       {(item.business_name || "Unnamed Business") +
        " - " +
        (item.carrier_name || "No Carrier") +
        " - " +
        (item.policy_number || "No Policy")}
      </option>
     ))}
    </select>

    <button
 onClick={async () => {
  if (!profile?.policy_number) {
   setMessage("Select an account/profile first.");
   return;
  }

  setMessage(`Generating submission package for ${profile.policy_number}...`);

  await loadDashboard(profile.policy_number);

  setActiveTool("submission-builder");
  setMessage(`Submission package generated for ${profile.policy_number}.`);
 }}
 className="btn-primary"
>
 Generate Package
</button>
   </div>

   <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
    <ProfileDetail label="Insured" value={displayProfile?.business_name || "-"} />
    <ProfileDetail label="Carrier" value={lossqSafeCarrierDisplay(displayProfile)} />
    <ProfileDetail label="Policy" value={displayProfile?.policy_number || "-"} />
   </div>
  </div>

  {submissionBuilder?.submission_evidence && (
   <SubmissionEvidence
    evidence={submissionBuilder.submission_evidence}
    insured={submissionBuilder.account_profile?.business_name || ""}
    carrier={submissionBuilder.account_profile?.carrier_name || ""}
    policy={submissionBuilder.account_profile?.policy_number || ""}
   />
  )}

  {profile?.id && <LossRunComparison key={profile.id} api={API} profileId={profile.id} />}

  <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
   <MetricCard title="Renewal Score" value={effectiveSummary?.renewal_score ?? "-"} />
    <MetricCard title={dashboardText.riskLevel} value={effectiveSummary?.renewal_risk_level || "Not Rated"} />
   <MetricCard
     title={dashboardText.premiumForecast}
    value={
     effectivePremiumForecast?.expected_increase_percent != null
      ? `${effectivePremiumForecast.expected_increase_percent}%`
      : "-"
    }
   />
   <MetricCard
    title="Submission Readiness"
    value={
     effectiveSubmissionReadiness?.submission_readiness_score != null
      ? `${effectiveSubmissionReadiness.submission_readiness_score}/100`
      : "-"
    }
   />
  </div>

  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
   <TextCard
    title="Carrier Submission Talking Points"
    text={lossqSubmissionCarrierTalkingPoints(
     displayProfile || profile || {},
     visibleClaims.length ? visibleClaims : claims || [],
     policySchedule || [],
     effectivePremiumForecast || {},
     effectiveSubmissionReadiness || {}
    )}
   />

   <TextCard
    title="Carrier Opening Position"
    text={
     submissionBuilder?.executive_summary ||
     lossqSubmissionCarrierOpeningPosition(
      displayProfile || profile || {},
      visibleClaims.length ? visibleClaims : claims || []
     )
    }
   />
  </div>

  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
   <TextCard
    title="Broker Marketing Memo"
    text={
     submissionBuilder?.broker_marketing_memo ||
     "No broker marketing memo available yet."
    }
   />

   <TextCard
    title="Renewal Strategy"
    text={
     submissionBuilder?.renewal_strategy ||
     "No renewal strategy available yet."
    }
   />
  </div>

  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
   <TextCard
    title="Carrier Appetite"
    text={
     effectiveCarrierAppetite?.placement_summary ||
     effectiveCarrierAppetite?.market_strategy ||
     "No carrier appetite summary available yet."
    }
   />

   <TextCard
    title="Premium Forecast"
    text={
     effectivePremiumForecast?.forecast_summary ||
     "No premium forecast summary available yet."
    }
   />
  </div>

  <div className="mt-6">
   <TextCard
    title="Carrier Submission Email"
    text={
     submissionBuilder?.carrier_submission_email ||
     "No carrier submission email available yet."
    }
   />
  </div>
  <div className="mt-6">
   <ListCard
    title="Claim-by-Claim Loss Explanation"
    items={lossqSubmissionClaimExplanations(
     visibleClaims.length ? visibleClaims : claims || [],
     submissionBuilder?.loss_explanations || []
    )}
    color="purple"
   />
  </div>


  <div className="mt-8 flex flex-wrap gap-4">
   <button onClick={exportExecutiveReport} className="btn-success">
    Export Executive Report
   </button>

   <button onClick={generateCarrierPacket} className="btn-purple">
    Generate Carrier Packet
   </button>

   <button onClick={prepareCarrierEmail} className="btn-primary">
    Prepare Carrier Email
   </button>

   <button onClick={() => changeActiveTool("memo")} className="btn-secondary">
    Open Renewal Memo
   </button>
  </div>
 </section>
)}

     {activeTool === "summary" && (
      <section className="glass-panel p-6 md:p-8">
       <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between mb-8">
        <div>
         <p className="text-sm uppercase tracking-[0.25em] text-blue-300 mb-3">
          AI Underwriting Summary
         </p>

         <h2 className="text-2xl md:text-3xl font-bold">
          Executive Account Intelligence
         </h2>

         <p className="text-slate-400 mt-2 max-w-3xl">
          Full underwriting narrative using claim frequency, open claims, severity, policy schedule, carrier concerns, and saved exposure inputs.
         </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-slate-950/70 px-8 py-6 text-center min-w-[180px]">
         <div className="text-5xl font-black">
          {effectiveSummary?.renewal_score ?? "-"}
         </div>
         <div className="text-slate-400 text-sm mt-1">Renewal Score</div>

         <div className="mt-4 inline-flex rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-sm font-bold text-blue-200">
          {effectiveSummary?.renewal_risk_level || effectiveSummary?.risk_level || "Not Rated"}
         </div>
        </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
        <MetricCard title="Claims Used" value={effectiveSummary?.claims_used ?? effectiveSummary?.metrics?.total_claims ?? effectiveSummary?.renewal_metrics?.total_claims ?? "-"} />
        <MetricCard title="Open Claims" value={effectiveSummary?.metrics?.open_claims ?? effectiveSummary?.renewal_metrics?.open_claims ?? "-"} />
        <MetricCard title="Total Incurred" value={effectiveSummary?.metrics?.total_incurred != null ? `$${Number(effectiveSummary.metrics.total_incurred || 0).toLocaleString()}` : effectiveSummary?.renewal_metrics?.total_incurred != null ? `$${Number(effectiveSummary.renewal_metrics.total_incurred || 0).toLocaleString()}` : "-"} />
        <MetricCard title="Submission Strength" value={effectiveSummary?.submission_strength || "-"} />
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TextCard
         title="Executive Summary"
         text={
          effectiveSummary?.renewal_summary ||
          effectiveSummary?.summary ||
          effectiveSummary?.carrier_narrative ||
          "No executive summary available yet."
         }
        />

        <TextCard
         title="Broker Recommendation"
         text={
          effectiveSummary?.broker_recommendation ||
          effectiveSummary?.recommendation ||
          "Upload claims to generate a broker recommendation."
         }
        />
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <ListCard
         title="Renewal Drivers"
         items={
          Array.isArray(effectiveSummary?.renewal_drivers) && effectiveSummary.renewal_drivers.length
           ? effectiveSummary.renewal_drivers
           : Array.isArray(effectiveSummary?.recommended_actions) && effectiveSummary.recommended_actions.length
           ? effectiveSummary.recommended_actions
           : ["No renewal drivers available."]
         }
         color="blue"
        />

        <ListCard
         title="Carrier Concerns"
         items={
          Array.isArray(effectiveSummary?.carrier_concerns) && effectiveSummary.carrier_concerns.length
           ? effectiveSummary.carrier_concerns
           : Array.isArray(effectiveSummary?.missing_items) && effectiveSummary.missing_items.length
           ? effectiveSummary.missing_items
           : ["No carrier concerns available."]
         }
         color="red"
        />
       </div>

       {Array.isArray(effectiveSummary?.exposure_drivers) && effectiveSummary.exposure_drivers.length > 0 && (
        <div className="mt-6">
         <ListCard
          title="Exposure Inputs Used"
          items={effectiveSummary.exposure_drivers}
          color="purple"
         />
        </div>
       )}

       <div className="mt-6">
        <TextCard
         title="Carrier Narrative"
         text={
          effectiveSummary?.carrier_narrative ||
          effectiveSummary?.client_narrative ||
          "No carrier narrative available yet."
         }
        />
       </div>
      </section>
     )}

     {activeTool === "memo" && (
      <section className="glass-panel p-6 md:p-8">
       <h2 className="text-2xl md:text-3xl font-bold mb-6">AI Renewal Memo</h2>

       <div className="flex gap-4 mb-5">
        <button onClick={generateRenewalMemo} disabled={memoLoading} className="btn-purple disabled:opacity-50">
         {memoLoading ? "Generating..." : "Generate Renewal Memo"}
        </button>

        {renewalMemo && (
         <button onClick={copyRenewalMemo} className="btn-secondary">
          Copy Memo
         </button>
        )}
       </div>

       <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-5 max-h-[520px] overflow-y-auto">
        <pre className="whitespace-pre-wrap text-slate-300 leading-7 text-sm">
         {renewalMemo || "Generate a memo above."}
        </pre>
       </div>
      </section>
     )}

     {activeTool === "charts" && (
      <section className="glass-panel p-6 md:p-8">
       <h2 className="text-2xl md:text-3xl font-bold mb-3">
        Interactive Claim Development Charts
       </h2>

       <p className="text-slate-400 mb-6">
        Visualize loss trends, claim aging, severity distribution, and line-of-business concentration.
       </p>

       <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
        <MetricCard title="Reserve Pressure" value={reservePressureDisplay} />
        <MetricCard title="Open Claims" value={hasActiveAccount ? openClaims : "-"} />
        <MetricCard title="Total Reserve" value={hasActiveAccount ? `$${Number(totalReserve || 0).toLocaleString()}` : "-"} />
        <MetricCard title="Total Incurred" value={totalIncurredDisplay} />
       </div>

       <div className="mb-8 rounded-3xl border border-blue-400/20 bg-blue-500/10 p-5">
        <p className="text-sm font-semibold text-blue-200 mb-2">
         Model Prediction View
        </p>
        <p className="text-sm text-slate-300 leading-6">
         {modelChartNarrative}
        </p>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <ChartCard title="Prediction Scores">
         <ResponsiveContainer width="100%" height={300}>
          <BarChart data={modelScoreChartData}>
           <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
           <XAxis dataKey="name" stroke="#94a3b8" />
           <YAxis stroke="#94a3b8" domain={[0, 100]} />
           <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
           <Bar dataKey="value" fill="#38bdf8" radius={[8, 8, 0, 0]} />
          </BarChart>
         </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Premium Forecast Range">
         <ResponsiveContainer width="100%" height={300}>
          <BarChart data={premiumForecastRangeData}>
           <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
           <XAxis dataKey="name" stroke="#94a3b8" />
           <YAxis stroke="#94a3b8" />
           <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
           <Bar dataKey="value" fill="#a78bfa" radius={[8, 8, 0, 0]} />
          </BarChart>
         </ResponsiveContainer>
        </ChartCard>
       </div>

       {modelLossDriverLineData.length > 0 && (
        <div className="mb-8">
         <ChartCard title="Model Loss Drivers by Line">
          <ResponsiveContainer width="100%" height={340}>
           <BarChart data={modelLossDriverLineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="name" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
            <Bar dataKey="incurred" fill="#38bdf8" radius={[8, 8, 0, 0]} />
            <Bar dataKey="reserve" fill="#f59e0b" radius={[8, 8, 0, 0]} />
            <Bar dataKey="claims" fill="#22c55e" radius={[8, 8, 0, 0]} />
            <Bar dataKey="litigation" fill="#ef4444" radius={[8, 8, 0, 0]} />
           </BarChart>
          </ResponsiveContainer>
         </ChartCard>
        </div>
       )}

       <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-5 mb-6">
        <h3 className="font-semibold mb-2">Trend Intelligence</h3>
        <p className="text-slate-300">{trendNoteDisplay}</p>
       </div>

       {policySchedule.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-5 mb-6 overflow-x-auto">
         <h3 className="font-semibold mb-3">Policies Feeding This Analysis</h3>
         <table className="w-full min-w-[760px] text-sm">
          <thead>
           <tr className="border-b border-white/10 text-left text-slate-300">
            <th className="py-3 pr-4">Line / Coverage</th>
            <th className="py-3 pr-4">Policy Number</th>
            <th className="py-3 pr-4">Claims</th>
            <th className="py-3 pr-4">Total Incurred</th>
           </tr>
          </thead>
          <tbody>
           {lossqStrictCleanPolicySchedule(policySchedule).map((policy: any, index: number) => {
            const policyNumber = normalizePolicyNumber(policy?.policy_number);
            const stats = scheduleClaimStats[policyNumber];
            return (
             <tr key={policy?.policy_number || index} className="border-b border-white/10">
              <td className="py-3 pr-4 text-white">
               {lossqLineOfBusinessFromObject(policy)}
              </td>
              <td className="py-3 pr-4 font-semibold text-blue-200">
               {lossqPolicyNumberFromObject(policy)}
              </td>
              <td className="py-3 pr-4">
               {stats?.count ?? policy?.claim_count ?? "-"}
              </td>
              <td className="py-3 pr-4">
               ${Number(stats?.totalIncurred ?? policy?.total_incurred ?? 0).toLocaleString()}
              </td>
             </tr>
            );
           })}
          </tbody>
         </table>
        </div>
       )}

       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ChartCard title="Incurred Loss Trend">
         <ResponsiveContainer width="100%" height={280}>
          <LineChart data={lossTrendData}>
           <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
           <XAxis dataKey="name" stroke="#94a3b8" />
           <YAxis stroke="#94a3b8" />
           <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
           <Line type="monotone" dataKey="value" stroke="#38bdf8" strokeWidth={4} dot={{ fill: "#38bdf8", strokeWidth: 2, r: 5 }} />
          </LineChart>
         </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Open Claim Aging">
         <ResponsiveContainer width="100%" height={280}>
          <BarChart data={agingData}>
           <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
           <XAxis dataKey="name" stroke="#94a3b8" />
           <YAxis stroke="#94a3b8" />
           <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
           <Bar dataKey="value" fill="#f59e0b" radius={[8, 8, 0, 0]} />
          </BarChart>
         </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Severity Distribution">
         <ResponsiveContainer width="100%" height={280}>
          <PieChart>
           <Pie data={severityData} dataKey="value" nameKey="name" outerRadius={100} label>
            {severityData.map((_, index) => {
             const colors = ["#22c55e", "#eab308", "#f97316", "#ef4444"];
             return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
            })}
           </Pie>
           <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
          </PieChart>
         </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Incurred by Line of Business">
         <ResponsiveContainer width="100%" height={280}>
          <BarChart data={lineData}>
           <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
           <XAxis dataKey="name" stroke="#94a3b8" />
           <YAxis stroke="#94a3b8" />
           <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
           <Bar dataKey="value" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
          </BarChart>
         </ResponsiveContainer>
        </ChartCard>
       </div>
      </section>
     )}

     {activeTool === "claims" && (
      <section className="glass-panel p-6 md:p-8">
       <h2 className="text-2xl md:text-3xl font-bold mb-6">Claims Analysis</h2>

       <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
         <MetricCard title={dashboardText.totalClaims} value={totalClaimsDisplay} />
		<MetricCard title={dashboardText.openClaims} value={openClaimsDisplay} />
		<MetricCard title="Flagged Claims" value={flaggedClaimsDisplay} />
		<MetricCard title={dashboardText.totalIncurred} value={totalIncurredDisplay} />
       </div>

       <div className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
         <thead>
          <tr className="border-b border-white/10 text-left text-slate-300">
           {[
            ["claim_number", "Claim #"],
            ["line", "Policy Line"],
            ["status", "Status"],
            ["paid", "Paid"],
            ["reserve", "Reserve"],
            ["total", "Total"],
            ["policy", "Policy"],
            ["flag", "Flag"],
           ].map(([key, label]) => (
            <th key={key} className="pb-4">
             <button
              type="button"
              onClick={() =>
               setClaimAnalysisSort((current) => ({
                key,
                direction:
                 current.key === key && current.direction === "asc"
                  ? "desc"
                  : "asc",
               }))
              }
              className="inline-flex items-center gap-2 text-left text-slate-300 hover:text-white"
              title={`Sort by ${label}`}
             >
              <span>{label}</span>
              <span className="text-xs text-blue-300">
               {claimAnalysisSort.key === key
                ? claimAnalysisSort.direction === "asc"
                 ? String.fromCharCode(9650)
                 : String.fromCharCode(9660)
                : String.fromCharCode(8597)}
              </span>
             </button>
            </th>
           ))}
          </tr>
         </thead>

<tbody>
 {groupedVisibleClaims.length === 0 && (
  <tr className="border-b border-white/10 text-slate-400">
   <td className="py-6 text-center" colSpan={8}>
    No claims found for the selected account. Upload or select another account to view claim-level detail.
   </td>
  </tr>
 )}

 {[...groupedVisibleClaims]
 .sort((a: any, b: any) => {
   const moneyValue = (value: any) => {
    const cleaned = String(value || "").replace(/[^0-9.-]/g, "");
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
   };

   const textValue = (value: any) => String(value || "").trim().toLowerCase();

   const claimSortValue = (claim: any) => {
    const paid = moneyValue(claim?.paid_amount || claim?.paid || claim?.paidAmount);
    const reserve = moneyValue(claim?.reserve_amount || claim?.reserve || claim?.reserveAmount);
    const total = Number(getClaimIncurred(claim) || paid + reserve || 0);

    switch (claimAnalysisSort.key) {
     case "claim_number":
      return textValue(claim?.claim_number || claim?.claimNumber || claim?.claim_no);
     case "line":
      return textValue(claim?.line_of_business || claim?.line || claim?.coverage || claim?.lob);
     case "status":
      return textValue(claim?.status);
     case "paid":
      return paid;
     case "reserve":
      return reserve;
     case "total":
      return total;
     case "policy":
      return textValue(claim?.policy_number || claim?.policy || claim?.policyNumber);
     case "flag":
      return textValue(lossqDashboardClaimFlagV1(claim));
     default:
      return total;
    }
   };

   const av = claimSortValue(a);
   const bv = claimSortValue(b);

   let comparison = 0;

   if (typeof av === "number" && typeof bv === "number") {
    comparison = av - bv;
   } else {
    comparison = String(av).localeCompare(String(bv), undefined, {
     numeric: true,
     sensitivity: "base",
    });
   }

   return claimAnalysisSort.direction === "asc" ? comparison : -comparison;
  })
  .slice(claimAnalysisPageStartIndex, claimAnalysisPageEndIndex)
  .map((claim: any) => {
   const cleanPolicyKey = (value: any) =>
    String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

   const policyFamilyTokens = (policyNumber: any) =>
    String(policyNumber || "")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((token) => /[A-Z]/.test(token) && token.length >= 2);

   const getPolicyNumber = (item: any) =>
    String(
     item?.policy_number ||
      item?.policyNumber ||
      item?.policy_no ||
      item?.policy ||
      ""
    ).trim();

   const getPolicyLine = (item: any) =>
    String(
     item?.line_of_business ||
      item?.policy_type ||
      item?.line_coverage ||
      item?.coverage ||
      item?.line ||
      item?.lob ||
      ""
    ).trim();

   const isGenericLine = (value: any) => {
    const clean = String(value || "").trim().toLowerCase();
    return !clean || ["policy", "policies", "coverage", "line", "unknown", "n/a", "none", "-"].includes(clean);
   };

   const claimNumberText = String(
    claim?.claim_number || claim?.claimNumber || claim?.claim_no || ""
   ).toUpperCase();

   const claimPolicyKey = cleanPolicyKey(
    claim?.policy_number || claim?.policy || claim?.policyNumber || claim?.policy_no
   );

   const policyCandidates = (policySchedule || [])
   .map((policy: any) => {
     const policyNumber = getPolicyNumber(policy);
     const line = getPolicyLine(policy);

     return {
      policy,
      policyNumber,
      line,
      policyKey: cleanPolicyKey(policyNumber),
      tokens: policyFamilyTokens(policyNumber),
     };
    })
   .filter((item: any) => item.policyKey || item.line);

   const matchedPolicy =
    policyCandidates.find((item: any) =>
     item.tokens.some((token: string) =>
      new RegExp(`(^|[^A-Z0-9])${token}([^A-Z0-9]|$)`).test(claimNumberText)
     )
    ) ||
    policyCandidates.find((item: any) => item.policyKey && item.policyKey === claimPolicyKey) ||
    policyCandidates.find((item: any) =>
     item.policyKey &&
     claimPolicyKey &&
     (item.policyKey.includes(claimPolicyKey) || claimPolicyKey.includes(item.policyKey))
    );

   const originalClaimLine =
    claim?.line_of_business || claim?.claim_type || claim?.line || claim?.coverage || claim?.lob || "";

   // LOSSQ_CLAIMS_POLICY_LINE_DISPLAY_FIRST_V2


   // Claims table Line should show the policy line first, such as CGL.


   // Claim-level values like Bodily Injury / Property Damage / Completed Ops are coverage triggers.


   const displayLine =


    matchedPolicy?.line && !isGenericLine(matchedPolicy.line)


     ? matchedPolicy.line


     : !isGenericLine(originalClaimLine)


      ? originalClaimLine


      : "-";

   const policyNumberOnly = (value: any) => {
    const raw = String(value || "").trim();
    const normalized = normalizePolicyNumber(raw);
    const candidate = normalized || raw;
    const candidateKey = cleanPolicyKey(candidate);
    if (!candidate || !/[A-Z]/i.test(candidate) || !/\d/.test(candidate)) return "";
    if (
     candidateKey.startsWith("UPLOAD") ||
     ["LINECOVERAGE", "LINEOFBUSINESS", "LINE", "POLICY"].includes(candidateKey)
    ) return "";
    return candidate;
   };

   const displayPolicyNumber =
    policyNumberOnly(claim?.policy_number || claim?.policyNumber || claim?.policy_no || claim?.policy) ||
    policyNumberOnly(matchedPolicy?.policyNumber) ||
    "-";
   return (
  <tr
   key={claim.id || claim.claim_number}
   className="border-b border-white/10 text-slate-300"
  >
   <td className="py-4">
    <button
     type="button"
     onClick={() => openClaimRecord(claim)}
     className="text-left text-blue-300 hover:text-blue-200 underline"
    >
     {claim.claim_number || "Unnamed Claim"}
    </button>
   </td>

   <td>{displayLine}</td>
   <td>{claim.status || "-"}</td>
   <td>${Number(claim.paid_amount || claim.paid || 0).toLocaleString()}</td>
   <td>${Number(claim.reserve_amount || claim.reserve || 0).toLocaleString()}</td>
   <td>${Number(getClaimIncurred(claim)).toLocaleString()}</td>
   <td>{displayPolicyNumber}</td>

   <td>
    {(() => {
     const dashboardFlag = lossqDashboardClaimFlagV1(claim);

     return dashboardFlag !== "None" ? (
      <span className="text-red-300">{dashboardFlag}</span>
     ) : (
      <span className="text-slate-500">None</span>
     );
    })()}
   </td>
  </tr>
   );
  })}
</tbody>
</table>
</div>

{groupedVisibleClaims.length > CLAIMS_ANALYSIS_PAGE_SIZE && (
 <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-4 text-sm text-slate-300 sm:flex-row sm:items-center sm:justify-between">
  <span>
   Showing {claimAnalysisPageStartIndex + 1}-{claimAnalysisPageEndIndex} of {groupedVisibleClaims.length} claims
  </span>
  <div className="flex items-center gap-3">
   <button
    type="button"
    onClick={() => setClaimAnalysisPage((page) => Math.max(1, page - 1))}
    disabled={boundedClaimAnalysisPage <= 1}
    className="rounded-lg border border-white/10 px-4 py-2 font-semibold text-slate-200 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-white/10"
   >
    Previous
   </button>
   <span className="text-slate-400">
    Page {boundedClaimAnalysisPage} of {claimAnalysisPageCount}
   </span>
   <button
    type="button"
    onClick={() => setClaimAnalysisPage((page) => Math.min(claimAnalysisPageCount, page + 1))}
    disabled={boundedClaimAnalysisPage >= claimAnalysisPageCount}
    className="rounded-lg border border-white/10 px-4 py-2 font-semibold text-slate-200 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-white/10"
   >
    Next
   </button>
  </div>
 </div>
)}

{selectedClaimDetail && (
 <div className="mt-6 rounded-2xl border border-blue-400/20 bg-blue-500/10 p-5">
  <div className="flex items-start justify-between gap-4">
   <div>
    <p className="text-xs uppercase tracking-[0.25em] text-blue-200">Claim Detail Preview</p>
    <h3 className="mt-2 text-xl font-bold text-white">{selectedClaimDetail.claim_number || "Unnamed Claim"}</h3>
   </div>
   <button
    type="button"
    onClick={() => setSelectedClaimDetail(null)}
    className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
   >
    Close
   </button>
  </div>

  <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
   {[
    ["Policy", selectedClaimDetail.policy_number || "-"],
    ["Policy Line", selectedClaimDetail.line_of_business || selectedClaimDetail.claim_type || "-"],
    ["Status", selectedClaimDetail.status || "-"],
    ["Total", `$${Number(getClaimIncurred(selectedClaimDetail)).toLocaleString()}`],
   ].map(([label, value]) => (
    <div key={label} className="rounded-xl border border-white/10 bg-slate-950/70 p-3">
     <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500">{label}</p>
     <p className="mt-1 font-semibold text-white">{value}</p>
    </div>
   ))}
  </div>

  <p className="mt-4 text-slate-300">
   {selectedClaimDetail.description || "No description available."}
  </p>
 </div>
)}
</section>
)}
</section>
</div>

<button

    onClick={() => setCopilotOpen(!copilotOpen)}
    className="fixed bottom-6 right-6 z-50 rounded-full bg-blue-600 hover:bg-blue-500 px-6 py-4 font-semibold shadow-2xl shadow-blue-600/40"
   >
    {copilotOpen ? "Close Copilot" : "Ask Copilot"}
   </button>

   {copilotOpen && (
    <div className="fixed bottom-24 right-6 z-50 w-[420px] max-w-[calc(100vw-3rem)] bg-slate-950/95 backdrop-blur-xl border border-blue-400/30 rounded-3xl shadow-2xl shadow-blue-900/40 overflow-hidden">
     <div className="bg-white/5 px-5 py-4 flex justify-between border-b border-white/10">
      <div>
       <h2 className="font-semibold">AI Underwriting Copilot</h2>
       <p className="text-xs text-slate-400">
         Account: {getAccountDisplayName(profile) || "No account selected"} | Policy: {displayProfile?.policy_number || "N/A"}
       </p>
      </div>

      <button onClick={() => setCopilotOpen(false)} className="text-slate-400 hover:text-white">
       Close
      </button>
     </div>

     <div className="p-5 max-h-[520px] overflow-y-auto">
      {[
       "What are the biggest renewal concerns?",
       "Summarize litigation exposure.",
       "What claims should concern carriers?",
       "What should the broker explain before submission?",
      ].map((q) => (
       <button
        key={q}
        onClick={() => askCopilot(q)}
        className="w-full text-left bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-3 py-2 text-sm mb-2"
       >
        {q}
       </button>
      ))}

      <div className="flex gap-2 mt-4">
       <input
        value={copilotQuestion}
        onChange={(e) => setCopilotQuestion(e.target.value)}
        placeholder="Ask a question..."
        className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-400"
       />

       <button onClick={() => askCopilot()} disabled={copilotLoading} className="btn-primary disabled:opacity-50">
        {copilotLoading ? "..." : "Ask"}
       </button>
      </div>

      {copilotAnswer && (
       <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mt-4">
        <p className="text-slate-300 whitespace-pre-line text-sm leading-7">
         {copilotAnswer}
        </p>
       </div>
      )}
     </div>
    </div>
   )}

   <style jsx global>{`
   .glass-panel {
     border-radius: 1.5rem;
     border: 1px solid rgba(255, 255, 255, 0.1);
     background: rgba(15, 23, 42, 0.68);
     backdrop-filter: blur(18px);
     box-shadow: 0 24px 80px rgba(2, 6, 23, 0.45);
    }

   .btn-primary {
     border-radius: 0.9rem;
     background: linear-gradient(135deg, #2563eb, #0ea5e9);
     padding: 0.75rem 1.15rem;
     font-weight: 700;
     color: white;
     box-shadow: 0 14px 35px rgba(37, 99, 235, 0.25);
     transition: 0.2s ease;
    }

   .btn-primary:hover {
     transform: translateY(-1px);
     filter: brightness(1.08);
    }

   .btn-secondary {
     border-radius: 0.9rem;
     border: 1px solid rgba(255, 255, 255, 0.12);
     background: rgba(255, 255, 255, 0.07);
     padding: 0.75rem 1.15rem;
     font-weight: 700;
     color: white;
     transition: 0.2s ease;
    }

   .btn-secondary:hover {
     background: rgba(255, 255, 255, 0.12);
    }

   .btn-success {
     border-radius: 0.9rem;
     background: linear-gradient(135deg, #059669, #22c55e);
     padding: 0.75rem 1.15rem;
     font-weight: 700;
     color: white;
     box-shadow: 0 14px 35px rgba(34, 197, 94, 0.2);
    }

   .btn-purple {
     border-radius: 0.9rem;
     background: linear-gradient(135deg, #7c3aed, #a855f7);
     padding: 0.75rem 1.15rem;
     font-weight: 700;
     color: white;
     box-shadow: 0 14px 35px rgba(168, 85, 247, 0.2);
    }

   .btn-danger {
     border-radius: 0.9rem;
     background: linear-gradient(135deg, #dc2626, #f43f5e);
     padding: 0.75rem 1.15rem;
     font-weight: 700;
     color: white;
     box-shadow: 0 14px 35px rgba(244, 63, 94, 0.2);
    }
   `}</style>
  </main>
 );
}

function LoadingScreen({ title, subtitle }: { title: string; subtitle: string }) {
 return (
  <main className="min-h-screen bg-[#020617] text-white flex items-center justify-center px-6">
   <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#1d4ed866,transparent_35%)]" />
   <div className="relative text-center rounded-3xl border border-white/10 bg-white/10 backdrop-blur-xl p-10 shadow-2xl">
    <div className="mx-auto mb-5 h-12 w-12 rounded-full border-4 border-blue-400/30 border-t-blue-400 animate-spin" />
    <div className="text-3xl font-bold mb-3">{title}</div>
    <div className="text-slate-400">{subtitle}</div>
   </div>
  </main>
 );
}

function NavButton({ href, children }: { href: string; children: ReactNode }) {
 return (
  <a href={href} className="btn-secondary block text-center">
   {children}
  </a>
 );
}

function ToolButton({
 active,
 onClick,
 children,
}: {
 active: boolean;
 onClick: () => void;
 children: ReactNode;
}) {
 return (
  <button
   onClick={onClick}
   className={`mb-2 rounded-2xl px-4 py-3 text-left font-semibold transition ${
    active
     ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
     : "text-slate-300 hover:bg-white/10 hover:text-white"
   }`}
  >
   {children}
  </button>
 );
}

function MobileToolButton({
 active,
 onClick,
 children,
}: {
 active: boolean;
 onClick: () => void;
 children: ReactNode;
}) {
 return (
  <button
   onClick={onClick}
   className={`rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap ${
    active ? "bg-blue-600 text-white" : "bg-white/10 text-slate-300"
   }`}
  >
   {children}
  </button>
 );
}

function ProfileDetail({ label, value }: { label: string; value: any }) {
 return (
  <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
   <div className="text-xs uppercase tracking-[0.2em] text-blue-300 mb-2">{label}</div>
   <div className="font-bold break-words">{value || "-"}</div>
  </div>
 );
}

function Input({
 label,
 value,
 onChange,
}: {
 label: string;
 value: string;
 onChange: (value: string) => void;
}) {
 return (
  <div>
   <label className="block text-sm text-blue-200 mb-2">{label}</label>
   <input
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="w-full bg-slate-950/70 border border-white/10 rounded-2xl px-4 py-3 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20"
   />
  </div>
 );
}

function MetricCard({ title, value }: { title: string; value: any }) {
 return (
  <div className="rounded-3xl border border-white/10 bg-white/[0.07] backdrop-blur-xl p-6 shadow-2xl shadow-slate-950/30">
   <div className="text-slate-400 mb-3 text-sm">{title}</div>
   <div className="text-2xl font-black break-words">{value || "-"}</div>
  </div>
 );
}

function TextCard({ title, text }: { title: string; text: string }) {
 return (
  <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
   <h3 className="font-bold text-lg mb-3">{title}</h3>
   <p className="text-slate-300 leading-7">{text}</p>
  </div>
 );
}

function renewalFollowUp(item: string): { ask: string; contact: string } {
 const checks = [
  [/valuation|evaluation|currently valued|loss.run date/i, "Carrier", "Can you send the latest loss run with the valuation date shown?"],
  [/writing carrier|policy schedule|policy.*(?:effective|expiration|number)/i, "Account team", "Can you confirm the writing carrier and send the policy schedule with the applicable policy numbers and dates?"],
  [/exposure|payroll|revenue|vehicle count|employee count/i, "Broker or insured", "Can you confirm the current figures for the applicable missing exposures and the period they cover?"],
  [/litigat|legal posture|counsel/i, "Carrier or adjuster", "Can you confirm the current litigation status and the next milestone?"],
  [/open claim|reserve support/i, "Carrier or adjuster", "Can you share the current claim status, what is driving the reserve, and the next review date?"],
  [/large.loss|high.reserve|severe/i, "Broker and adjuster", "What drove the loss, and what corrective steps have been taken?"],
  [/description|narrative|loss.control/i, "Account team", "Can you add a short explanation supported by the account or claim notes?"],
 ] as const;
 const match = checks.find(([pattern]) => pattern.test(item));
 return match
  ? { contact: match[1], ask: match[2] }
  : { contact: "Account team", ask: "Who can confirm this item, and what document or note would resolve it?" };
}

function RenewalFollowUps({ items }: { items: unknown }) {
 if (!Array.isArray(items)) return null;
 const gaps = [...new Set(items.flatMap((item: unknown) =>
  typeof item === "string" && item.trim() && !/^no material missing items identified\.?$/i.test(item.trim())
   ? [item.trim()]
   : [],
 ))];
 if (!gaps.length) return null;

 return (
  <section aria-label="Renewal follow-ups" className="mb-6 rounded-3xl border border-white/10 bg-white/[0.05] p-5">
   <h3 className="mb-4 text-lg font-bold">What’s missing and what to ask next</h3>
   <ul className="divide-y divide-white/10">
    {gaps.map((gap) => {
     const { ask, contact } = renewalFollowUp(gap);
     return (
      <li key={gap} className="py-3">
       <p className="font-semibold">{gap}</p>
       <p className="mt-1 text-sm text-slate-300">{contact} · {ask}</p>
      </li>
     );
    })}
   </ul>
  </section>
 );
}

function ListCard({
 title,
 items,
 color,
}: {
 title: string;
 items: string[];
 color: "blue" | "red" | "purple";
}) {
 const dot =
  color === "red"
   ? "bg-red-400"
   : color === "purple"
   ? "bg-purple-400"
   : "bg-blue-400";

 return (
  <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-5">
   <h3 className="font-bold text-lg mb-4">{title}</h3>
   <ul className="space-y-3 text-slate-300">
    {items.map((item: string, index: number) => (
     <li key={index} className="flex gap-3">
      <span className={`mt-2 h-2 w-2 rounded-full ${dot}`} />
      <span>{item}</span>
     </li>
    ))}
   </ul>
  </div>
 );
}

function ChartCard({
 title,
 children,
}: {
 title: string;
 children: ReactNode;
}) {
 return (
  <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
   <h3 className="font-bold mb-4">{title}</h3>
   {children}
  </div>
 );
}
