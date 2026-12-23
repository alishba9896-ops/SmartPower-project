import { createContext, useContext, useEffect, useMemo, useState } from "react";

const LanguageContext = createContext(null);

const urdu = {
  "Overview": "جائزہ",
  "Energy management": "توانائی کا انتظام",
  "Insights": "تجزیے",
  "Account": "اکاؤنٹ",
  "Dashboard": "ڈیش بورڈ",
  "Appliances": "گھریلو آلات",
  "Meter readings": "میٹر ریڈنگز",
  "Bill estimate": "بل کا تخمینہ",
  "Backup planner": "بجلی بند ہونے کا منصوبہ",
  "Demand forecast": "بجلی کے استعمال کا اندازہ",
  "Usage patterns": "استعمال کے رجحانات",
  "Recommendations": "مشورے",
  "Reports": "رپورٹس",
  "Model lab": "ماڈلز کا موازنہ",
  "Settings & privacy": "ترتیبات اور رازداری",
  "Skip to content": "اصل مواد پر جائیں",
  "Close navigation": "مینو بند کریں",
  "Open menu": "مینو کھولیں",
  "Close menu": "مینو بند کریں",
  "Household energy insights": "گھر کی بجلی کے استعمال کی معلومات",
  "Signed in": "سائن اِن ہے",
  "Sign out": "سائن آؤٹ",
  "Loading view…": "صفحہ لوڈ ہو رہا ہے…",
  "Household energy management": "گھر کی توانائی کا انتظام",
  "Estimates are for guidance and may vary from actual usage.": "یہ اندازے رہنمائی کے لیے ہیں، اصل استعمال مختلف ہو سکتا ہے۔",
  "Language": "زبان",
  "English": "English",
  "Urdu": "اردو",
  "SMARTPOWER WORKSPACE": "اسمارٹ پاور ورک اسپیس",
  "Checking your session…": "آپ کا سیشن چیک ہو رہا ہے…",

  "Energy overview": "گھر کی بجلی کا خلاصہ",
  "A clear view of your household electricity use.": "گھر میں بجلی کے استعمال کو آسانی سے سمجھیں۔",
  "＋ Add meter reading": "＋ میٹر ریڈنگ شامل کریں",
  "GET STARTED": "شروع کریں",
  "Your energy overview starts here": "اپنے بجلی کے استعمال کا جائزہ یہاں سے شروع کریں",
  "Add your appliances and meter readings to see household insights, forecasts and cost estimates.": "گھریلو آلات اور میٹر ریڈنگز شامل کریں تاکہ استعمال، آئندہ اندازے اور اخراجات دیکھ سکیں۔",
  "Add appliances": "آلات شامل کریں",
  "Add or import readings": "ریڈنگ شامل یا درآمد کریں",
  "Loading demo data…": "نمونہ ڈیٹا لوڈ ہو رہا ہے…",
  "Load demo data": "نمونہ ڈیٹا شامل کریں",
  "Demo data includes 13 example appliances and about 120 days of synthetic readings. It is added only to an empty workspace.": "نمونہ ڈیٹا میں 13 گھریلو آلات اور تقریباً 120 دن کی بنائی ہوئی ریڈنگز شامل ہیں۔ یہ صرف خالی ورک اسپیس میں شامل ہوتا ہے۔",
  "Loaded {{appliances}} sample appliances and {{readings}} synthetic meter readings.": "{{appliances}} نمونہ آلات اور {{readings}} مصنوعی میٹر ریڈنگز شامل کی گئیں۔",
  "HOME ENERGY STATUS": "گھر میں بجلی کی صورتحال",
  "Good morning.": "صبح بخیر۔",
  "Good afternoon.": "دوپہر بخیر۔",
  "Good evening.": "شام بخیر۔",
  "Here is what SmartPower found in your household today.": "آج آپ کے گھر کے بجلی استعمال کا خلاصہ۔",
  "Current estimate": "موجودہ تخمینہ",
  "7-day forecast": "اگلے 7 دن کا اندازہ",
  "Budget alert:": "بجٹ کی اطلاع:",
  "at the current pace {{month}} will reach about {{projected}} kWh, above your {{budget}} kWh budget.": "موجودہ رفتار سے {{month}} میں استعمال تقریباً {{projected}} kWh ہو سکتا ہے، جو آپ کے {{budget}} kWh بجٹ سے زیادہ ہے۔",
  "{{count}} unusually high day in the last 30 days.": "گزشتہ 30 دن میں {{count}} دن استعمال معمول سے زیادہ تھا۔",
  "{{count}} unusually high days in the last 30 days.": "گزشتہ 30 دن میں {{count}} دن استعمال معمول سے زیادہ تھا۔",
  "Review": "دیکھیں",
  "registered": "درج شدہ",
  "Estimated use / day": "روزانہ اندازاً استعمال",
  "from appliance list": "آلات کی فہرست کے مطابق",
  "Average, last 7 readings": "آخری 7 ریڈنگز کی اوسط",
  "latest: {{kwh}} kWh on {{date}}": "تازہ ترین: {{date}} کو {{kwh}} kWh",
  "no readings yet": "ابھی کوئی ریڈنگ نہیں",
  "Estimated monthly bill": "ماہانہ بل کا تخمینہ",
  "Set tariff": "فی یونٹ قیمت درج کریں",
  "energy charge only": "صرف بجلی کے استعمال کا خرچ",
  "Monthly budget": "ماہانہ بجلی بجٹ",
  "{{month}} so far": "اب تک {{month}}",
  "{{recorded}} of {{days}} days recorded · projected month-end {{kwh}} kWh": "{{days}} میں سے {{recorded}} دن درج · مہینے کے آخر کا اندازہ {{kwh}} kWh",
  "Set a monthly kWh budget in Settings to track it here.": "یہاں بجٹ دیکھنے کے لیے ترتیبات میں ماہانہ kWh بجٹ درج کریں۔",
  "Next 7 days (AI forecast)": "اگلے 7 دن (کمپیوٹر کا اندازہ)",
  "The forecast appears once about three weeks of readings are stored.": "تقریباً تین ہفتوں کی ریڈنگز درج ہونے کے بعد اندازہ دکھایا جائے گا۔",
  "see details": "تفصیل دیکھیں",
  "Carbon footprint (last 30 readings)": "آخری 30 ریڈنگز سے کاربن کا اندازہ",
  "No readings yet.": "ابھی کوئی ریڈنگ نہیں۔",
  "Approximation using about 0.45 kg CO₂ per kWh of grid electricity.": "یہ اندازہ ہے: گرڈ کی ہر kWh بجلی پر تقریباً 0.45 کلو CO₂۔",
  "Daily consumption (last 30 readings)": "روزانہ استعمال (آخری 30 ریڈنگز)",
  "Top appliances (kWh per day)": "سب سے زیادہ بجلی استعمال کرنے والے آلات (روزانہ kWh)",
  "No appliances yet.": "ابھی کوئی آلہ درج نہیں۔",

  "Appliance Management": "گھریلو آلات کا انتظام",
  "Register what your household uses. Consumption = (Wattage × Quantity × Hours) / 1000": "گھر کے آلات درج کریں۔ استعمال کا حساب: واٹ × تعداد × گھنٹے ÷ 1000",
  "Appliance added.": "آلہ شامل ہو گیا۔",
  "Appliance updated.": "آلے کی معلومات اپ ڈیٹ ہو گئیں۔",
  "Add an appliance": "نیا آلہ شامل کریں",
  "Update appliance": "آلے کی معلومات تبدیل کریں",
  "Name": "نام",
  "Watts (one unit)": "ایک آلے کی طاقت (واٹ)",
  "Quantity": "تعداد",
  "Hours per day (0–24)": "روزانہ استعمال کے گھنٹے (0–24)",
  "Importance": "اہمیت",
  "Essential": "ضروری",
  "Important": "اہم",
  "Optional": "اختیاری",
  "Add": "شامل کریں",
  "Save changes": "تبدیلیاں محفوظ کریں",
  "Cancel": "منسوخ کریں",
  "No appliances yet": "ابھی کوئی آلہ درج نہیں",
  "Add your first appliance using the form above.": "اوپر دیے گئے فارم سے اپنا پہلا آلہ شامل کریں۔",
  "Registered appliances ({{count}})": "درج شدہ آلات ({{count}})",
  "Appliance": "آلہ",
  "Watts": "واٹ",
  "Qty": "تعداد",
  "Hours/day": "گھنٹے/دن",
  "kWh/day": "kWh/دن",
  "kWh/month": "kWh/مہینہ",
  "Share": "حصہ",
  "Edit": "ترمیم",
  "Delete": "حذف کریں",
  "Estimated total": "کل تخمینہ",
  "Weekly total: {{kwh}} kWh · Monthly uses a 30-day month.": "ہفتہ وار کل: {{kwh}} kWh · ماہانہ حساب 30 دن کے مہینے پر ہے۔",
  "Delete \"{{name}}\"?": "\"{{name}}\" حذف کریں؟",

  "Daily Electricity Readings": "روزانہ بجلی کی میٹر ریڈنگز",
  "Record the kWh shown on your meter each day": "ہر روز میٹر پر دکھائی گئی kWh درج کریں",
  "Import CSV": "CSV درآمد کریں",
  "Export CSV": "CSV برآمد کریں",
  "Saved {{date}}: {{kwh}} kWh.": "{{date}} کی {{kwh}} kWh ریڈنگ محفوظ ہو گئی۔",
  "Replace the existing record?": "موجودہ ریڈنگ کی جگہ نئی ریڈنگ رکھیں؟",
  "Imported {{imported}} reading(s); skipped {{skipped}} invalid row(s). Existing dates were kept.": "{{imported}} ریڈنگز درآمد ہوئیں؛ {{skipped}} غلط قطاریں چھوڑ دی گئیں۔ پہلے سے موجود تاریخیں برقرار رہیں۔",
  "Add a reading": "ریڈنگ شامل کریں",
  "Date": "تاریخ",
  "Electricity used (kWh)": "استعمال شدہ بجلی (kWh)",
  "Save reading": "ریڈنگ محفوظ کریں",
  "CSV files need a date column and a kwh column. Dates must be in YYYY-MM-DD format; invalid rows are skipped and reported.": "CSV میں date اور kwh کالم ہونا ضروری ہیں۔ تاریخ YYYY-MM-DD فارمیٹ میں دیں؛ غلط قطاریں چھوڑ دی جائیں گی۔",
  "No readings yet": "ابھی کوئی ریڈنگ درج نہیں",
  "Add a meter reading above or import a CSV file to get started.": "شروع کرنے کے لیے اوپر میٹر ریڈنگ شامل کریں یا CSV درآمد کریں۔",
  "Stored readings ({{count}})": "محفوظ ریڈنگز ({{count}})",
  "Search by date": "تاریخ سے تلاش کریں",
  "{{count}} matching reading": "{{count}} ریڈنگ ملی",
  "{{count}} matching readings": "{{count}} ریڈنگز ملیں",
  "No readings match that date.": "اس تاریخ کی کوئی ریڈنگ نہیں ملی۔",
  "Show latest 20": "تازہ ترین 20 دکھائیں",
  "Show all {{count}}": "تمام {{count}} دکھائیں",

  "Electricity bill estimator": "بجلی کے بل کا تخمینہ",
  "See how everyday energy use adds up, with a clear cost outlook.": "روزمرہ بجلی کے استعمال اور اس کے متوقع خرچ کو سمجھیں۔",
  "ESTIMATE WORKSPACE": "بل کا تخمینہ",
  "Your energy rate": "آپ کے بجلی کے نرخ",
  "Tariff per kWh": "فی kWh قیمت",
  "Currency (e.g. PKR, $)": "کرنسی (مثلاً PKR، $)",
  "Save tariff": "نرخ محفوظ کریں",
  "Enter your tariff above to see the estimate.": "تخمینہ دیکھنے کے لیے اوپر فی یونٹ قیمت درج کریں۔",
  "Add appliances to see the estimate.": "تخمینہ دیکھنے کے لیے آلات شامل کریں۔",
  "Where your energy cost goes": "بجلی کا خرچ کن آلات پر ہے",
  "Daily": "روزانہ",
  "Weekly": "ہفتہ وار",
  "Monthly": "ماہانہ",
  "30-day month": "30 دن کا مہینہ",
  "Based on your real meter readings ({{average}} kWh/day average): about {{cost}} per month.": "آپ کی اصل میٹر ریڈنگز (اوسط {{average}} kWh/دن) کے مطابق: تقریباً {{cost}} ماہانہ۔",
  "Note:": "نوٹ:",

  "Power Outage Backup Planner": "بجلی بند ہونے پر بیک اپ کا منصوبہ",
  "Knapsack search: pick the best appliances within your inverter and battery limits": "انورٹر اور بیٹری کی گنجائش کے مطابق چلنے والے آلات کا انتخاب",
  "Your backup system": "آپ کے بیک اپ سسٹم کی تفصیل",
  "Inverter power (W)": "انورٹر کی طاقت (واٹ)",
  "Battery energy (kWh)": "بیٹری کی توانائی (kWh)",
  "Backup duration (hours)": "بیک اپ کا وقت (گھنٹے)",
  "Create plans": "منصوبہ بنائیں",
  "No appliance can be supported with these limits.": "ان حدود میں کوئی آلہ نہیں چلایا جا سکتا۔",
  "Usable load limit": "زیادہ سے زیادہ قابلِ استعمال لوڈ",
  "limited by {{binding}}": "{{binding}} کی وجہ سے محدود",
  "inverter power": "انورٹر کی طاقت",
  "battery energy": "بیٹری کی توانائی",
  "Warning:": "انتباہ:",
  "Essential appliances covered:": "ضروری آلات میں سے چلائے جا سکیں گے:",
  "Excluded appliances ({{count}})": "شامل نہ کیے گئے آلات ({{count}})",
  "Limits respected:": "حدود کے اندر:",
  "YES": "ہاں",
  "NO (internal error)": "نہیں (اندرونی خرابی)",
  "Safety notes": "حفاظتی ہدایات",
  "Appliances are assumed to run non-stop for the whole backup time.": "حساب میں فرض کیا گیا ہے کہ آلات پورے بیک اپ وقت مسلسل چلیں گے۔",
  "Remaining:": "باقی گنجائش:",
  "inverter headroom": "انورٹر کی اضافی گنجائش",
  "max runtime at this load ≈": "اس لوڈ پر زیادہ سے زیادہ دورانیہ تقریباً",
  "(ideal)": "(بغیر نقصان کے)",

  "AI Demand Prediction": "بجلی کے استعمال کا اندازہ",
  "Linear Regression forecast for the next 7 days": "پچھلی ریڈنگز کی بنیاد پر اگلے 7 دن کا اندازہ",
  "Record daily meter readings (or import a CSV) so the model has history to learn from.": "روزانہ میٹر ریڈنگ درج کریں یا CSV درآمد کریں تاکہ نظام پچھلے استعمال سے اندازہ لگا سکے۔",
  "Not enough history yet: {{usable}} usable day(s), at least {{needed}} needed ({{readings}} readings stored). Add about 3 weeks of consecutive daily readings.": "ابھی ریکارڈ کم ہے: {{usable}} دن قابلِ استعمال ہیں، کم از کم {{needed}} دن چاہییں (کل {{readings}} ریڈنگز محفوظ ہیں)۔ تقریباً 3 ہفتے روزانہ ریڈنگ درج کریں۔",
  "Your electricity forecast": "آپ کی بجلی کے استعمال کا اندازہ",
  "A simple estimate for the next 7 days, based on your past meter readings. It is not a guaranteed bill or a promise of exact usage.": "آپ کی پچھلی میٹر ریڈنگز سے اگلے 7 دن کا آسان اندازہ۔ یہ یقینی بل یا بالکل درست استعمال کی ضمانت نہیں۔",
  "How to read this page": "یہ صفحہ کیسے سمجھیں",
  "The chart shows your recorded daily use first, then the estimated use for the next seven days. The table gives the estimate for each day. These are estimates, not actual meter readings.": "چارٹ میں پہلے آپ کا درج شدہ روزانہ استعمال اور پھر اگلے سات دن کا اندازہ دکھایا گیا ہے۔ جدول میں ہر دن کا اندازہ ہے۔ یہ اندازے ہیں، اصل میٹر ریڈنگز نہیں۔",
  "Average forecast difference": "اندازے اور اصل استعمال کا اوسط فرق",
  "On average, how many kWh the model's past predictions were away from the real reading. Lower usually means closer.": "پچھلے اندازے اصل ریڈنگ سے اوسطاً کتنے kWh مختلف تھے۔ کم فرق کا مطلب عموماً بہتر اندازہ ہے۔",
  "Large-miss score": "بڑے فرق کا پیمانہ",
  "This score gives extra weight to days when the estimate was far off. Lower is better.": "یہ پیمانہ ان دنوں کو زیادہ اہمیت دیتا ہے جب اندازہ اصل سے کافی مختلف تھا۔ کم ہونا بہتر ہے۔",
  "Simple comparison": "سادہ موازنہ",
  "A basic guess that tomorrow will use the same electricity as the previous day.": "سادہ اندازہ کہ کل بھی اتنی ہی بجلی استعمال ہوگی جتنی پچھلے دن ہوئی۔",
  "Estimated use, next 7 days": "اگلے 7 دن کا اندازاً استعمال",
  "total across all 7 days": "ساتوں دن کا مجموعہ",
  "Recorded use and estimated use": "درج شدہ اور اندازاً استعمال",
  "Recorded use": "درج شدہ استعمال",
  "Estimated use": "اندازاً استعمال",
  "Estimated use by day": "ہر دن کا اندازاً استعمال",
  "Estimated kWh": "اندازاً kWh",
  "What does reliability mean?": "اعتماد کی سطح کا کیا مطلب ہے؟",
  "This is a guide to how much history and test accuracy the model has—not a guarantee that future use will match.": "یہ پچھلے ریکارڈ اور آزمائشی درستگی کی بنیاد پر رہنمائی ہے، اس بات کی ضمانت نہیں کہ آئندہ استعمال یہی ہوگا۔",
  "Good": "اچھا",
  "Moderate": "درمیانہ",
  "Low": "کم",
  "Model details (optional)": "ماڈل کی تکنیکی تفصیل (اختیاری)",
  "Model trained on {{train}} days and tested on the newest {{test}} days (time order, no shuffling).": "ماڈل نے {{train}} دنوں سے سیکھا اور تازہ ترین {{test}} دنوں پر جانچا گیا (تاریخی ترتیب برقرار رکھی گئی)۔",
  "MAE (test)": "آزمائشی اوسط فرق",
  "RMSE (test)": "بڑے فرق کا آزمائشی پیمانہ",
  "Naive baseline MAE": "سادہ اندازے کا اوسط فرق",

  "Unusual Consumption Detection": "روزانہ استعمال کے رجحانات",
  "Decision Tree classifies each day as Low, Normal or High": "یہ نظام ہر دن کے استعمال کو کم، معمول یا زیادہ قرار دیتا ہے۔",
  "Understand your daily electricity use": "اپنے روزانہ بجلی کے استعمال کو سمجھیں",
  "See how each day compares with your usual use. High use is a signal to review, not proof of a fault.": "دیکھیں کہ ہر دن کا استعمال معمول سے کتنا مختلف ہے۔ زیادہ استعمال صرف توجہ دینے کا اشارہ ہے، خرابی کا ثبوت نہیں۔",
  "What do these categories mean?": "ان درجوں کا کیا مطلب ہے؟",
  "Normal": "معمول",
  "High": "زیادہ",
  "These labels compare readings with your own history. They do not compare your home with other households.": "یہ درجے آپ کی ریڈنگز کا آپ کے اپنے پچھلے ریکارڈ سے موازنہ کرتے ہیں، دوسرے گھروں سے نہیں۔",
  "Days needing a closer look": "وہ دن جنہیں دوبارہ دیکھنا مفید ہو سکتا ہے",
  "No unusually high days in the last 30 days.": "گزشتہ 30 دن میں کوئی غیر معمولی زیادہ استعمال والا دن نہیں ملا۔",
  "A day is flagged if the tree says High or usage is above the High limit.": "دن کو نشان زد کیا جاتا ہے اگر نظام اسے زیادہ قرار دے یا استعمال مقررہ حد سے اوپر ہو۔",
  "Check a meter reading": "میٹر ریڈنگ کی جانچ کریں",
  "Enter a reading to compare it with your usual pattern.": "اپنی معمول کی عادت سے موازنہ کرنے کے لیے ریڈنگ درج کریں۔",
  "Today's kWh": "آج کی kWh",
  "Check reading": "ریڈنگ دیکھیں",
  "Result:": "نتیجہ:",
  "confidence": "اعتماد",
  "Usual-use comparison:": "معمول کے استعمال سے موازنہ:",
  "High-use limit": "زیادہ استعمال کی حد",
  "How often was the category right on past test days": "پچھلے آزمائشی دنوں میں درجے کی درستگی",
  "out of {{days}} test days": "{{days}} آزمائشی دنوں میں سے",
  "Lower than": "اس سے کم",
  "Usual range": "معمول کی حد",
  "average {{value}} kWh": "اوسط {{value}} kWh",
  "Above": "اس سے زیادہ",
  "Daily readings compared with the high-use level": "روزانہ ریڈنگز اور زیادہ استعمال کی حد کا موازنہ",
  "Tree + usage limit": "درجہ بندی اور استعمال کی حد",
  "Tree": "درجہ بندی",
  "Usage limit": "استعمال کی حد",
  "The system has only seen one type of usage ({{category}}), so it cannot yet learn to separate low, usual and high days. Add more varied readings.": "ابھی نظام نے صرف ایک ہی قسم کا استعمال ({{category}}) دیکھا ہے، اس لیے کم، معمول اور زیادہ دنوں میں فرق نہیں سیکھ سکا۔ مختلف استعمال کی مزید ریڈنگز شامل کریں۔",
  "Not enough readings to identify patterns yet.": "رجحانات پہچاننے کے لیے ابھی ریڈنگز کم ہیں۔",
  "Technical details (optional)": "تکنیکی تفصیل (اختیاری)",
  "How the check works": "یہ جانچ کیسے کام کرتی ہے",
  "Low / Normal / High classifiers": "کم، معمول اور زیادہ استعمال کی درجہ بندی",
  "Performance on unseen test days": "نئے آزمائشی دنوں کے نتائج",
  "Confusion matrix (rows = actual, columns = predicted)": "موازنہ جدول (قطاریں = اصل، کالم = اندازہ)",
  "Pred Low": "اندازہ: کم",
  "Pred Normal": "اندازہ: معمول",
  "Pred High": "اندازہ: زیادہ",
  "Actual": "اصل",
  "Trained on the older {{days}} days.": "ماڈل نے پہلے کے {{days}} دنوں سے سیکھا۔",
  "Feature importance:": "اہم عوامل:",
  "Classes with 0 test days have no meaningful score.": "جن درجوں کے آزمائشی دن صفر ہوں، ان کا اسکور معنی خیز نہیں۔",
  "Accuracy (unseen days)": "نئے دنوں پر درستگی",
  "Precision": "درست مثبت نتائج",
  "Recall": "پہچانے گئے مثبت نتائج",
  "Test days": "آزمائشی دن",
  "Flagged by": "نشان لگانے کی وجہ",
  "Confidence": "اعتماد کی سطح",

  "Energy-Saving Recommendations": "بجلی بچانے کے مشورے",
  "Rule-based advice adapts to your appliances, readings, and monthly budget.": "یہ مشورے آپ کے آلات، ریڈنگز اور ماہانہ بجٹ کے مطابق ہیں۔",
  "Refresh advice": "مشورے تازہ کریں",
  "Advice is built from your appliance list.": "مشورے آپ کے درج شدہ آلات کی بنیاد پر ہیں۔",
  "Estimated use now": "موجودہ اندازاً استعمال",
  "Potential saving": "ممکنہ بچت",
  "≈ {{value}} kWh per month": "تقریباً {{value}} kWh ماہانہ",
  "Money saved per month": "ماہانہ مالی بچت",
  "Your usage already looks efficient. Keep your records up to date for new advice.": "آپ کا استعمال فی الحال مؤثر دکھائی دیتا ہے۔ نئے مشوروں کے لیے ریکارڈ تازہ رکھیں۔",
  "Why:": "وجہ:",
  "Estimated saving: {{value}} kWh/day": "اندازاً بچت: {{value}} kWh/دن",
  "about {{value}} kWh/month": "تقریباً {{value}} kWh/مہینہ",
  "What-if simulator": "بچت کا اندازہ لگائیں",
  "Drag a slider to see what happens if you run an appliance for fewer hours each day.": "سلائیڈر بدلیں اور دیکھیں کہ روزانہ کم گھنٹے چلانے سے کتنی بچت ہو سکتی ہے۔",
  "{{hours}} h/day now": "اب {{hours}} گھنٹے/دن",
  "Reduce {{name}} usage": "{{name}} کا استعمال کم کریں",
  "Saved per day": "روزانہ بچت",
  "Saved per month": "ماہانہ بچت",
  "Savings are estimates from your recorded appliances and hours. Only the best saving per appliance is counted, so nothing is counted twice.": "بچت کا اندازہ درج شدہ آلات اور ان کے اوقات سے لگایا گیا ہے۔ ہر آلے کی صرف بہترین بچت گنی گئی ہے تاکہ دوبارہ شمار نہ ہو۔",

  "Reports and Statistics": "استعمال کی رپورٹس اور اعداد و شمار",
  "Summaries calculated from your meter readings": "آپ کی میٹر ریڈنگز کا خلاصہ",
  "Add readings to see your household consumption reports.": "گھر کے استعمال کی رپورٹ دیکھنے کے لیے ریڈنگز شامل کریں۔",
  "Total consumed": "کل استعمال",
  "{{days}} readings · {{first}} → {{last}}": "{{days}} ریڈنگز · {{first}} → {{last}}",
  "Average per day": "روزانہ اوسط",
  "Highest day": "سب سے زیادہ استعمال",
  "Lowest day": "سب سے کم استعمال",
  "Daily consumption (last 60 readings)": "روزانہ استعمال (آخری 60 ریڈنگز)",
  "Average by day of week": "ہفتے کے دن کے لحاظ سے اوسط",
  "Consumption comparisons": "استعمال کا موازنہ",
  "Last 7 days vs previous 7 days:": "آخری 7 دن بمقابلہ اس سے پہلے کے 7 دن:",
  "Latest month vs previous month:": "تازہ ترین مہینہ بمقابلہ پچھلا مہینہ:",
  "Weekdays vs weekends:": "کام کے دن بمقابلہ ہفتہ وار تعطیلات:",
  "Days above the overall average:": "مجموعی اوسط سے زیادہ استعمال والے دن:",
  "Estimated carbon footprint, last 30 readings:": "آخری 30 ریڈنگز سے کاربن کا اندازہ:",
  "about {{factor}} kg per kWh, an approximation": "تقریباً {{factor}} کلو فی kWh، یہ ایک اندازہ ہے",
  "Weekly summary": "ہفتہ وار خلاصہ",
  "Monthly summary": "ماہانہ خلاصہ",
  "Top 5 electricity-consuming appliances": "بجلی زیادہ استعمال کرنے والے 5 آلات",
  "Period": "مدت",
  "Total kWh": "کل kWh",
  "Avg/day": "اوسط/دن",
  "Days": "دن",
  "not enough data": "ڈیٹا ناکافی ہے",
  "not enough data yet": "ابھی ڈیٹا ناکافی ہے",
  "Change:": "تبدیلی:",

  "Permitted algorithms compared fairly on your own history": "آپ کے ریکارڈ پر مختلف طریقوں کا منصفانہ موازنہ",
  "Every model sees the same features ({{features}}) and the same split: {{split}}. Trained on {{train}} days, tested on the newest {{test}} days.": "ہر ماڈل کو وہی معلومات ({{features}}) اور وہی تقسیم دی گئی: {{split}}۔ {{train}} دنوں سے سیکھا، تازہ ترین {{test}} دنوں پر جانچا۔",
  "Next-day demand: error on unseen days (lower is better)": "اگلے دن کا اندازہ: نئے دنوں پر فرق (کم بہتر ہے)",
  "Forecasting results": "استعمال کے اندازے کے نتائج",
  "Model": "ماڈل",
  "MAE": "اوسط فرق",
  "RMSE": "بڑے فرق کا پیمانہ",
  "Best MAE": "بہترین اوسط فرق",
  "Baseline": "سادہ موازنہ",
  "SmartPower uses Linear Regression for its forecast: it is competitive here, trains instantly and its coefficients can be explained to a household. A neural network needs far more history than a single household produces.": "SmartPower استعمال کا اندازہ لگانے کے لیے ایک سادہ ریاضیاتی طریقہ استعمال کرتا ہے۔ یہ جلد سیکھتا ہے اور اس کی وجہ سمجھائی جا سکتی ہے۔ نیورل نیٹ ورک کو ایک گھر سے کہیں زیادہ ریکارڈ درکار ہوتا ہے۔",
  "Accuracy": "درستگی",
  "Macro F1": "درجہ بندی کا مجموعی اسکور",
  "Best": "بہترین",
  "Rules learned by the Decision Tree": "استعمال کے درجے طے کرنے والے اصول",
  "Low below {{low}} kWh · High above {{high}} kWh.": "{{low}} kWh سے کم = کم استعمال · {{high}} kWh سے زیادہ = زیادہ استعمال۔",

  "Settings and privacy": "ترتیبات اور رازداری",
  "Your budget, your data, your control": "آپ کا بجٹ، آپ کا ڈیٹا، آپ کا اختیار",
  "Monthly electricity budget": "ماہانہ بجلی بجٹ",
  "Budget (kWh per month)": "ماہانہ بجٹ (kWh)",
  "Save budget": "بجٹ محفوظ کریں",
  "The dashboard compares your month-to-date use with this budget and warns you when the projected total exceeds it.": "ڈیش بورڈ ماہ کے استعمال کا بجٹ سے موازنہ کرے گا اور حد سے بڑھنے کے امکان پر اطلاع دے گا۔",
  "Where your data lives": "آپ کا ڈیٹا کہاں محفوظ ہے",
  "Your household data is stored in Supabase in a workspace isolated to your signed-in account.": "آپ کے گھر کا ڈیٹا Supabase میں آپ کے اکاؤنٹ کے الگ محفوظ حصے میں رکھا جاتا ہے۔",
  "Supabase handles account authentication. SmartPower's energy analysis runs in this application; it does not send household data to an AI service.": "اکاؤنٹ کی تصدیق Supabase کرتا ہے۔ بجلی کا تجزیہ اسی ایپ میں ہوتا ہے؛ گھر کا ڈیٹا کسی بیرونی AI سروس کو نہیں بھیجا جاتا۔",
  "Only household totals are stored: no names, addresses or meter numbers.": "صرف گھریلو استعمال کا ڈیٹا محفوظ ہوتا ہے؛ نام، پتے یا میٹر نمبر نہیں۔",
  "Download all my data (JSON)": "اپنا تمام ڈیٹا ڈاؤن لوڈ کریں (JSON)",
  "Erase everything": "تمام ڈیٹا مٹائیں",
  "This permanently deletes appliances, readings, forecasts and settings. Download a copy first if you may need it.": "اس سے آلات، ریڈنگز، اندازے اور ترتیبات مستقل طور پر حذف ہوں گے۔ ضرورت پڑ سکتی ہو تو پہلے نقل ڈاؤن لوڈ کریں۔",
  "Type ERASE to confirm": "تصدیق کے لیے ERASE لکھیں",
  "Erase all data": "تمام ڈیٹا مٹائیں",

  "Create your account": "اپنا اکاؤنٹ بنائیں",
  "Welcome back": "خوش آمدید",
  "Reset your password": "پاس ورڈ دوبارہ بنائیں",
  "Set a new password": "نیا پاس ورڈ مقرر کریں",
  "Update password": "پاس ورڈ اپ ڈیٹ کریں",
  "Send reset link": "پاس ورڈ لنک بھیجیں",
  "Create account": "اکاؤنٹ بنائیں",
  "Sign in": "سائن اِن",
  "HOUSEHOLD ENERGY, MADE CLEAR": "گھر کی بجلی کا آسان حساب",
  "Make every unit of energy count.": "بجلی کا ہر یونٹ سمجھداری سے استعمال کریں۔",
  "Understand your usage, plan ahead, and make informed decisions for your home.": "اپنا استعمال سمجھیں، پہلے سے منصوبہ بنائیں، اور گھر کے لیے بہتر فیصلے کریں۔",
  "Follow daily electricity use": "روزانہ بجلی کا استعمال دیکھیں",
  "Explore forecasts and patterns": "اندازے اور رجحانات سمجھیں",
  "Keep your household workspace private": "گھر کا ڈیٹا اپنے اکاؤنٹ میں محفوظ رکھیں",
  "SmartPower · Household energy insights": "اسمارٹ پاور · گھر کی بجلی کے استعمال کی معلومات",
  "Choose a new password for your account.": "اپنے اکاؤنٹ کے لیے نیا پاس ورڈ منتخب کریں۔",
  "Enter your email and we’ll send a password reset link.": "اپنا ای میل درج کریں، ہم پاس ورڈ بدلنے کا لنک بھیجیں گے۔",
  "Set up your private energy workspace.": "اپنا نجی توانائی ورک اسپیس بنائیں۔",
  "Sign in to continue to your energy workspace.": "اپنے توانائی ورک اسپیس میں جانے کے لیے سائن اِن کریں۔",
  "Email address": "ای میل",
  "New password": "نیا پاس ورڈ",
  "Password": "پاس ورڈ",
  "Confirm password": "پاس ورڈ کی تصدیق",
  "At least 6 characters": "کم از کم 6 حروف",
  "Re-enter your password": "پاس ورڈ دوبارہ درج کریں",
  "Forgot password?": "پاس ورڈ بھول گئے؟",
  "Please wait…": "انتظار کریں…",
  "Remembered your password?": "پاس ورڈ یاد آ گیا؟",
  "Already have an account?": "کیا پہلے سے اکاؤنٹ ہے؟",
  "New to SmartPower?": "اسمارٹ پاور پر نئے ہیں؟",
  "Create an account": "اکاؤنٹ بنائیں",
  "Your household data is kept in a separate workspace for each account.": "ہر اکاؤنٹ کا گھریلو ڈیٹا الگ محفوظ رکھا جاتا ہے۔",
  "Supabase is not configured yet. Add the project URL and anon key to the server environment, then reload.": "Supabase ابھی ترتیب نہیں دیا گیا۔ سرور میں پروجیکٹ URL اور anon key شامل کر کے دوبارہ لوڈ کریں۔",
  "The passwords do not match.": "پاس ورڈ ایک جیسے نہیں ہیں۔",
  "If an account exists for that email, a password reset link has been sent.": "اگر اس ای میل کا اکاؤنٹ موجود ہے تو پاس ورڈ بدلنے کا لنک بھیج دیا گیا ہے۔",
  "Account created. Check your email to confirm your address, then sign in.": "اکاؤنٹ بن گیا۔ ای میل کی تصدیق کریں، پھر سائن اِن کریں۔",
  "Authentication failed. Please try again.": "سائن اِن نہیں ہو سکا۔ دوبارہ کوشش کریں۔",
  "Add SUPABASE_URL and SUPABASE_ANON_KEY to the project-root .env file, then restart Flask to enable authentication.": "سائن اِن فعال کرنے کے لیے پروجیکٹ کی .env فائل میں SUPABASE_URL اور SUPABASE_ANON_KEY شامل کر کے Flask دوبارہ چلائیں۔",
  "Loading…": "لوڈ ہو رہا ہے…",
  "Day": "دن",
  "Monday": "پیر",
  "Tuesday": "منگل",
  "Wednesday": "بدھ",
  "Thursday": "جمعرات",
  "Friday": "جمعہ",
  "Saturday": "ہفتہ",
  "Sunday": "اتوار",
  "Mon": "پیر",
  "Tue": "منگل",
  "Wed": "بدھ",
  "Thu": "جمعرات",
  "Fri": "جمعہ",
  "Sat": "ہفتہ",
  "Sun": "اتوار",
  "A simple trend-based calculation": "پچھلے استعمال کے رجحان کی بنیاد پر",
  "Tariff saved.": "فی یونٹ قیمت محفوظ ہو گئی۔",
  "Delete the reading for {{date}}?": "{{date}} کی ریڈنگ حذف کریں؟",
  "e.g. Air Conditioner": "مثلاً ایئر کنڈیشنر",
  "Inverter": "انورٹر",
  "Battery": "بیٹری",
  "of": "میں سے",
  "Plan 1: Essential-only": "منصوبہ 1: صرف ضروری آلات",
  "Plan 2: Optimized (Essential > Important > Optional)": "منصوبہ 2: ترجیح کے مطابق آلات",
  "All stored data was erased.": "محفوظ کیا گیا تمام ڈیٹا مٹا دیا گیا۔",
  "Monthly budget saved.": "ماہانہ بجٹ محفوظ ہو گیا۔",
  "Please enter your tariff per kWh.": "براہِ کرم فی kWh قیمت درج کریں۔",
  "Mean kWh": "اوسط kWh",
  "Previous day kWh": "پچھلے دن کی kWh",
  "Day of week": "ہفتے کا دن",
  "days": "دن",
  "Less than about a month of usable history - treat forecasts as rough guidance.": "ایک ماہ سے کم قابلِ استعمال ریکارڈ ہے، اس لیے اندازے کو عمومی رہنمائی سمجھیں۔",
  "One to two months of history is acceptable; more data will improve stability.": "ایک سے دو ماہ کا ریکارڈ قابلِ قبول ہے؛ مزید ڈیٹا اندازے کو بہتر کرے گا۔",
  "Two or more months of history gives the model a reasonable basis.": "دو یا زیادہ ماہ کا ریکارڈ اندازے کے لیے مناسب بنیاد فراہم کرتا ہے۔",
  "The error is high, so reliability was lowered.": "فرق زیادہ تھا، اس لیے اعتماد کی سطح کم کر دی گئی۔",
  "The model did not beat the naive 'same as yesterday' baseline on the test period.": "آزمائش کے دوران ماڈل پچھلے دن جتنا استعمال فرض کرنے والے سادہ اندازے سے بہتر نہیں تھا۔",
  "The test measures one-day-ahead accuracy; the 7-day forecast reuses its own earlier predictions, so later days are less certain.": "آزمائش اگلے دن کے اندازے کی درستگی ناپتی ہے؛ سات دن کے اندازے میں پہلے کے اندازوں کو دوبارہ استعمال کیا جاتا ہے، اس لیے بعد کے دن کم یقینی ہیں۔",
  "Class": "درجہ",
  "{{percent}}% of total cost": "کل خرچ کا {{percent}}%",
  "Wattage": "واٹ",
  "Daily usage hours": "روزانہ استعمال کے گھنٹے",
  "Electricity reading (kWh)": "بجلی کی ریڈنگ (kWh)",
  "Reading (kWh)": "ریڈنگ (kWh)",
  "Inverter power": "انورٹر کی طاقت",
  "Battery energy": "بیٹری کی توانائی",
  "Backup duration": "بیک اپ کا دورانیہ",
  "Tariff": "فی یونٹ قیمت",
  "Please sign in to access your household data.": "گھر کے ڈیٹا تک رسائی کے لیے سائن اِن کریں۔",
  "Cannot reach the SmartPower server. Start it with: python api.py": "SmartPower سرور سے رابطہ نہیں ہو سکا۔ اسے python api.py سے چلائیں۔",
  "Readings cannot be recorded for a future date.": "مستقبل کی تاریخ کے لیے ریڈنگ درج نہیں کی جا سکتی۔",
  "Appliance name is required (up to 60 characters).": "آلے کا نام درج کریں (زیادہ سے زیادہ 60 حروف)۔",
  "An appliance with that name already exists.": "اسی نام کا آلہ پہلے سے موجود ہے۔",
  "Importance must be Essential, Important or Optional.": "اہمیت ضروری، اہم یا اختیاری میں سے ہونی چاہیے۔",
  "Appliance not found.": "آلہ نہیں ملا۔",
  "No record exists for that date.": "اس تاریخ کی کوئی ریڈنگ موجود نہیں۔",
  "No CSV content was received.": "CSV فائل کا ڈیٹا موصول نہیں ہوا۔",
  "The file could not be read as CSV.": "فائل کو CSV کے طور پر نہیں پڑھا جا سکا۔",
  "The CSV needs a 'date' column and a 'kwh' (or consumption/usage/energy) column.": "CSV میں 'date' اور 'kwh' (یا consumption/usage/energy) کالم ہونا ضروری ہے۔",
  "No valid rows were found in the file.": "فائل میں کوئی درست قطار نہیں ملی۔",
  "Add appliances first so a backup plan can be created.": "بیک اپ منصوبہ بنانے سے پہلے آلات شامل کریں۔",
  "Estimated daily cost": "روزانہ خرچ کا تخمینہ",
  "Estimated weekly cost": "ہفتہ وار خرچ کا تخمینہ",
  "Estimated monthly cost": "ماہانہ خرچ کا تخمینہ",
  "This estimate covers the energy charge only (kWh x tariff). It EXCLUDES taxes, fixed charges, fuel adjustments, slab/tiered rates and other utility-specific charges unless you include them in the tariff.": "اس تخمینے میں صرف بجلی کے استعمال کا خرچ (kWh × فی یونٹ قیمت) شامل ہے۔ ٹیکس، مقررہ فیس، ایندھن کی ایڈجسٹمنٹ، مختلف سلیب کے نرخ اور دیگر مقامی چارجز شامل نہیں، الا یہ کہ آپ انہیں فی یونٹ قیمت میں شامل کریں۔",
  "This plan is a planning aid ONLY and does NOT guarantee electrical safety or compatibility.": "یہ منصوبہ صرف رہنمائی کے لیے ہے؛ یہ بجلی کے نظام کی حفاظت یا مطابقت کی ضمانت نہیں دیتا۔",
  "Check separately: starting/surge power of motors and compressors (fridge, pump, AC can need 2-7x running watts),": "موٹروں اور کمپریسرز کی شروع ہونے والی اضافی طاقت الگ سے جانچیں (فریج، پمپ اور اے سی کو چلنے کی طاقت سے 2 تا 7 گنا زیادہ طاقت درکار ہو سکتی ہے)،",
  "inverter efficiency losses, the battery's maximum depth of discharge, and cable/inverter compatibility.": "انورٹر میں توانائی کا نقصان، بیٹری کے زیادہ سے زیادہ ڈسچارج کی حد، اور تاروں و انورٹر کی مطابقت بھی جانچیں۔",
  "Leave a safety margin and follow the inverter/battery manufacturer's instructions.": "حفاظتی گنجائش رکھیں اور انورٹر/بیٹری بنانے والے کی ہدایات پر عمل کریں۔",
  "Not enough varied history to compare classifiers yet.": "درجہ بندی کے طریقوں کا موازنہ کرنے کے لیے مختلف نوعیت کا ریکارڈ ابھی ناکافی ہے۔",
  "Categories come from simple kWh thresholds (mean ± 1 standard deviation of the training period), so a tree that can cut on kWh recovers them almost exactly. Distance- and linear-based models do worse because the boundaries are sharp.": "استعمال کی قسمیں سادہ kWh حدود سے طے ہوتی ہیں (تربیتی مدت کی اوسط سے ایک معیاری انحراف اوپر یا نیچے)۔ اسی لیے kWh کی بنیاد پر فیصلے کرنے والا درخت انہیں تقریباً درست پہچان لیتا ہے۔ فاصلے یا خطی حساب والے ماڈلز کم درست ہوتے ہیں کیونکہ حدود واضح ہیں۔",
  "your Essential appliances together need about {{watts}} W more than the usable limit. Consider a larger inverter or battery, or a shorter duration.": "ضروری آلات کو مجموعی طور پر قابلِ استعمال حد سے تقریباً {{watts}} W زیادہ طاقت درکار ہے۔ بڑا انورٹر یا بیٹری استعمال کریں، یا بیک اپ کا دورانیہ کم کریں۔",
  "Recent consumption is above your historical average": "حالیہ استعمال پچھلی اوسط سے زیادہ ہے",
  "Good news: consumption has dropped recently": "اچھی خبر: حالیہ استعمال کم ہوا ہے",
  "Your meter readings are higher than your appliance list explains": "میٹر کی ریڈنگز آلات کی فہرست کے اندازے سے زیادہ ہیں",
  "Your appliance usage hours may be overestimated": "آلات کے استعمال کے درج کردہ گھنٹے شاید زیادہ ہیں",
  "Current usage is projected to exceed your monthly budget": "اندازے کے مطابق ماہانہ بجٹ سے زیادہ استعمال ہو سکتا ہے",
  "television": "ٹیلی وژن",
  "air conditioner": "ایئر کنڈیشنر",
  "lighting": "روشنی",
  "fan": "پنکھا",
  "water heater": "واٹر ہیٹر",
  "iron": "استری",
  "cooking appliance": "کھانا پکانے کا آلہ",
  "washing machine": "واشنگ مشین",
  "pump/motor": "پمپ/موٹر",
  "computer": "کمپیوٹر",
  "charger": "چارجر",
  "refrigerator": "فریج",
  "January": "جنوری",
  "February": "فروری",
  "March": "مارچ",
  "April": "اپریل",
  "May": "مئی",
  "June": "جون",
  "July": "جولائی",
  "August": "اگست",
  "September": "ستمبر",
  "October": "اکتوبر",
  "November": "نومبر",
  "December": "دسمبر",
  "Use the sleep timer and switch it off at the wall instead of leaving it on standby.": "سلیپ ٹائمر استعمال کریں اور اسٹینڈ بائی پر چھوڑنے کے بجائے سوئچ سے بند کریں۔",
  "Raise the thermostat a little, clean the filters and keep doors/windows closed while it runs.": "تھرموسٹیٹ تھوڑا بڑھائیں، فلٹر صاف کریں، اور چلتے وقت دروازے/کھڑکیاں بند رکھیں۔",
  "Switch lights off in empty rooms and use daylight; LED bulbs use far less power.": "خالی کمروں کی بتیاں بند کریں اور دن کی روشنی استعمال کریں؛ LED بلب بہت کم بجلی لیتے ہیں۔",
  "Run fans only in occupied rooms and at a lower speed when possible.": "پنکھے صرف استعمال والے کمروں میں چلائیں اور ممکن ہو تو رفتار کم رکھیں۔",
  "Use a timer, insulate the tank and heat only the water you need.": "ٹائمر استعمال کریں، ٹینک کو انسولیٹ کریں اور صرف ضرورت کا پانی گرم کریں۔",
  "Iron clothes in one batch and switch off just before the last items.": "کپڑے ایک ساتھ استری کریں اور آخری کپڑے سے پہلے استری بند کر دیں۔",
  "Cook in batches and use lids/right-sized containers to shorten run time.": "کھانا ایک ساتھ تیار کریں اور ڈھکن یا مناسب سائز کے برتن استعمال کریں تاکہ وقت کم لگے۔",
  "Run full loads on short/cold cycles where possible.": "ممکن ہو تو پوری مشین مختصر یا ٹھنڈے سائیکل پر چلائیں۔",
  "Use a timer or float switch so it runs only when needed.": "ٹائمر یا فلوٹ سوئچ لگائیں تاکہ یہ صرف ضرورت کے وقت چلے۔",
  "Enable sleep mode and switch off when idle.": "سلیپ موڈ فعال کریں اور استعمال نہ ہونے پر بند کر دیں۔",
  "Unplug chargers once the device is full.": "ڈیوائس مکمل چارج ہونے پر چارجر نکال دیں۔",
  "Keep door seals tight, let food cool before storing it and defrost regularly so the compressor works less.": "دروازے کی ربڑ مضبوط رکھیں، کھانا ٹھنڈا کر کے رکھیں، اور باقاعدگی سے برف صاف کریں تاکہ کمپریسر کم چلے۔",
};

function translateUrdu(text) {
  if (urdu[text]) return urdu[text];

  let match = text.match(/^History: (\d+) readings \((\d+) usable training\/testing days\)\.$/);
  if (match) return `ریکارڈ: ${match[1]} ریڈنگز (${match[2]} قابلِ استعمال تربیتی/آزمائشی دن)۔`;

  match = text.match(/^Average test error is ([\d.]+)% of typical daily use\.$/);
  if (match) return `آزمائشی دنوں میں اوسط فرق عام روزانہ استعمال کا ${match[1]}% تھا۔`;

  match = text.match(/^(.+) is required and must be a number\.$/);
  if (match) return `براہِ کرم ${urdu[match[1]] || match[1]} درج کریں۔`;

  match = text.match(/^(.+) must be a number\.$/);
  if (match) return `${urdu[match[1]] || match[1]} کی قدر عدد ہونی چاہیے۔`;

  match = text.match(/^(.+) must be a finite number\.$/);
  if (match) return `${urdu[match[1]] || match[1]} کی قدر درست عدد ہونی چاہیے۔`;

  match = text.match(/^(.+) must be a whole number\.$/);
  if (match) return `${urdu[match[1]] || match[1]} کی قدر مکمل عدد ہونی چاہیے۔`;

  match = text.match(/^(.+) must be (at least|greater than) ([\d.]+)\.$/);
  if (match) return `${urdu[match[1]] || match[1]} کی قدر ${match[2] === "at least" ? "کم از کم" : "سے زیادہ"} ${match[3]} ہونی چاہیے۔`;

  match = text.match(/^(.+) must not be greater than ([\d.]+)\.$/);
  if (match) return `${urdu[match[1]] || match[1]} کی قدر ${match[2]} سے زیادہ نہیں ہونی چاہیے۔`;

  match = text.match(/^(.+) must use the format YYYY-MM-DD\.$/);
  if (match) return `${urdu[match[1]] || match[1]} کی تاریخ YYYY-MM-DD فارمیٹ میں ہونی چاہیے۔`;

  match = text.match(/^A record for ([\d-]+) already exists \(([\d.]+) kWh\)\. Confirm to replace it\.$/);
  if (match) return `${match[1]} کی ریڈنگ پہلے سے موجود ہے (${match[2]} kWh)۔ اسے بدلنے کے لیے overwrite=true بھیجیں۔`;

  match = text.match(/^Request failed \((\d+)\)$/);
  if (match) return `درخواست مکمل نہیں ہو سکی (${match[1]})۔`;

  match = text.match(/^Shorten the running time of '(.+)'$/);
  if (match) return `’${match[1]}‘ کو روزانہ کم وقت چلائیں`;

  match = text.match(/^(Reduce its usage|Make it more efficient \(timers, maintenance, settings\)) for '(.+)' \(top consumer\)$/);
  if (match) return `${match[1].startsWith("Reduce") ? "’" + match[2] + "‘ کا استعمال کم کریں" : "’" + match[2] + "‘ کو زیادہ مؤثر بنائیں"} (زیادہ استعمال کرنے والا آلہ)`;

  match = text.match(/^Improve the efficiency of '(.+)'$/);
  if (match) return `’${match[1]}‘ کی کارکردگی بہتر بنائیں`;

  match = text.match(/^Use the optional '(.+)' one hour less per day$/);
  if (match) return `اختیاری آلہ ’${match[1]}‘ روزانہ ایک گھنٹہ کم چلائیں`;

  match = text.match(/^It runs ([\d.]+) h\/day, longer than the roughly ([\d.]+) h that is typical for a (.+)\. Cutting it to ([\d.]+) h saves ([\d.]+) kWh\/day\. Tip: (.+)$/);
  if (match) return `یہ آلہ روزانہ ${match[1]} گھنٹے چلتا ہے، جو ${urdu[match[3]] || match[3]} کے معمول کے تقریباً ${match[2]} گھنٹوں سے زیادہ ہے۔ اسے ${match[4]} گھنٹے تک چلانے سے روزانہ ${match[5]} kWh بچیں گے۔ مشورہ: ${urdu[match[6]] || match[6]}`;

  match = text.match(/^It uses ([\d.]+) kWh\/day \(([\d.]+)% of your estimated total\) and is rated (Essential|Important|Optional)\. A (\d+)% reduction saves ([\d.]+) kWh\/day\.(?: Tip: (.+))?$/);
  if (match) return `یہ روزانہ ${match[1]} kWh (${match[2]}% تخمینی کل استعمال) لیتا ہے اور اسے ’${urdu[match[3]]}‘ درج کیا گیا ہے۔ ${match[4]}% کمی سے روزانہ ${match[5]} kWh بچیں گے۔${match[6] ? ` مشورہ: ${urdu[match[6]] || match[6]}` : ""}`;

  match = text.match(/^It is among your top consumers \(([\d.]+) kWh\/day\) but must stay on, so reducing hours is not advised\. Tip: (.+)$/);
  if (match) return `یہ زیادہ بجلی استعمال کرنے والے آلات میں شامل ہے (${match[1]} kWh روزانہ)، لیکن اسے چلتا رہنا چاہیے، اس لیے اوقات کم کرنا مناسب نہیں۔ مشورہ: ${urdu[match[2]] || match[2]}`;

  match = text.match(/^It is marked Optional and uses ([\d.]+) kWh\/day; one hour less saves ([\d.]+) kWh\/day\.$/);
  if (match) return `یہ اختیاری آلہ روزانہ ${match[1]} kWh لیتا ہے؛ روزانہ ایک گھنٹہ کم چلانے سے ${match[2]} kWh بچیں گے۔`;

  match = text.match(/^Needs ([\d.]+) W, more than the inverter limit of ([\d.]+) W$/);
  if (match) return `اسے ${match[1]} W درکار ہیں، جو انورٹر کی ${match[2]} W حد سے زیادہ ہے۔`;

  match = text.match(/^Needs ([\d.]+) kWh for ([\d.]+) h, more than the battery's ([\d.]+) kWh$/);
  if (match) return `${match[2]} گھنٹے کے لیے اسے ${match[1]} kWh درکار ہیں، جو بیٹری کی ${match[3]} kWh گنجائش سے زیادہ ہے۔`;

  match = text.match(/^Not enough capacity left \(([\d.]+) W needed, ([\d.]+) W free\) after higher-priority appliances$/);
  if (match) return `زیادہ ترجیح والے آلات کے بعد گنجائش کم ہے (${match[1]} W درکار، ${match[2]} W خالی)۔`;

  match = text.match(/^Not part of this plan \(only Essential appliances are considered\)$/);
  if (match) return "یہ اس منصوبے میں شامل نہیں؛ اس میں صرف ضروری آلات رکھے جاتے ہیں۔";

  match = text.match(/^Left out by the optimizer in favour of a more valuable combination$/);
  if (match) return "بہتر ترجیحی مجموعہ منتخب ہونے کی وجہ سے شامل نہیں کیا گیا۔";

  match = text.match(/^The last 7 days average ([\d.]+) kWh\/day versus ([\d.]+) kWh\/day before \(([+-]?[\d.]+)%\)\. Returning to the earlier level would save ([\d.]+) kWh\/day\. Check for appliances left on or new heavy loads\.$/);
  if (match) return `گزشتہ 7 دن کا اوسط ${match[1]} kWh روزانہ تھا، اس سے پہلے ${match[2]} kWh روزانہ تھا (${match[3]}%)۔ پچھلی سطح پر آنے سے روزانہ ${match[4]} kWh بچیں گے۔ دیکھیں کہ کوئی آلہ چلتا تو نہیں رہ گیا یا نیا زیادہ بجلی لینے والا آلہ تو استعمال نہیں ہو رہا۔`;

  match = text.match(/^The last 7 days average ([\d.]+) kWh\/day, ([\d.]+)% below your earlier average of ([\d.]+) kWh\/day\. Keep up the current habits\.$/);
  if (match) return `گزشتہ 7 دن کا اوسط ${match[1]} kWh روزانہ رہا، جو پہلے کی ${match[3]} kWh روزانہ اوسط سے ${match[2]}% کم ہے۔ یہی عادتیں جاری رکھیں۔`;

  match = text.match(/^Readings average ([\d.]+) kWh\/day but registered appliances explain only ([\d.]+) kWh\/day\. Some appliances may be missing or used longer than recorded\.$/);
  if (match) return `ریڈنگز کا اوسط ${match[1]} kWh روزانہ ہے، جبکہ درج شدہ آلات صرف ${match[2]} kWh روزانہ کی وضاحت کرتے ہیں۔ ممکن ہے کچھ آلات درج نہ ہوں یا درج شدہ وقت سے زیادہ چلتے ہوں۔`;

  match = text.match(/^Readings average ([\d.]+) kWh\/day but your appliances add up to ([\d.]+) kWh\/day\. Update the hours so recommendations stay accurate\.$/);
  if (match) return `ریڈنگز کا اوسط ${match[1]} kWh روزانہ ہے، جبکہ آلات کے حساب سے ${match[2]} kWh روزانہ بنتے ہیں۔ مشورے درست رکھنے کے لیے استعمال کے گھنٹے اپ ڈیٹ کریں۔`;

  match = text.match(/^Your readings for (January|February|March|April|May|June|July|August|September|October|November|December) total ([\d.]+) kWh against a ([\d.]+) kWh budget, and current average use projects to ([\d.]+) kWh\.$/);
  if (match) return `${urdu[match[1]]} کی ریڈنگز کا مجموعہ ${match[2]} kWh ہے، جبکہ بجٹ ${match[3]} kWh ہے۔ موجودہ اوسط کے مطابق کل استعمال ${match[4]} kWh ہو سکتا ہے۔`;

  match = text.match(/^Your (\d+) recorded days average ([\d.]+) kWh\/day, projecting ([\d.]+) kWh against your ([\d.]+) kWh budget\. To stay within budget, keep use near ([\d.]+) kWh\/day over the (\d+) remaining calendar days \(about ([\d.]+) kWh\/day below your recent average\)\.$/);
  if (match) return `درج شدہ ${match[1]} دنوں کا اوسط ${match[2]} kWh روزانہ ہے، جس سے کل ${match[3]} kWh استعمال کا اندازہ ہے، جبکہ بجٹ ${match[4]} kWh ہے۔ بجٹ کے اندر رہنے کے لیے باقی ${match[6]} دنوں میں روزانہ تقریباً ${match[5]} kWh استعمال کریں (حالیہ اوسط سے تقریباً ${match[7]} kWh روزانہ کم)۔`;

  match = text.match(/^Your latest recorded month totaled ([\d.]+) kWh against a ([\d.]+) kWh budget \(projection: ([\d.]+) kWh\)\.$/);
  if (match) return `تازہ ترین مہینے کا درج شدہ استعمال ${match[1]} kWh تھا، جبکہ بجٹ ${match[2]} kWh ہے (اندازہ: ${match[3]} kWh)۔`;

  return text;
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem("smartpower-language") === "ur" ? "ur" : "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = language === "ur" ? "ur" : "en";
    document.documentElement.dir = language === "ur" ? "rtl" : "ltr";
    try {
      localStorage.setItem("smartpower-language", language);
    } catch {
      // The selected language still works for this session if storage is unavailable.
    }
  }, [language]);

  const t = useMemo(() => (text, values = {}) => {
    let translated = language === "ur" ? translateUrdu(text) : text;
    for (const [key, value] of Object.entries(values)) {
      translated = translated.replaceAll(`{{${key}}}`, String(value));
    }
    return translated;
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, t }), [language, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used within LanguageProvider.");
  return value;
}

export function LanguageSwitch({ className = "" }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <label className={`language-switch ${className}`.trim()}>
      <span className="sr-only">{t("Language")}</span>
      <select aria-label={t("Language")} value={language} onChange={(event) => setLanguage(event.target.value)}>
        <option value="en">English</option>
        <option value="ur">اردو</option>
      </select>
    </label>
  );
}
