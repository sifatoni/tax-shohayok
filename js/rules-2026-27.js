/*
 * করবর্ষ ২০২৬-২৭ (আয়বছর ১ জুলাই ২০২৫ – ৩০ জুন ২০২৬) এর করের নিয়ম।
 *
 * প্রতিটি নিয়মের সাথে `verified` ও `source` আছে। verified: false মানে
 * সূত্রগুলোর মধ্যে মতভেদ আছে বা সরকারি নথি থেকে নিশ্চিত করা যায়নি।
 * অ্যাপ এগুলোর পাশে "যাচাই প্রয়োজন" দেখায়। প্রতি বছর বাজেটের পর
 * এই ফাইলটা একজন কর বিশেষজ্ঞকে দিয়ে হালনাগাদ ও যাচাই করাতে হবে।
 *
 * Sources checked (Nov 2026):
 *  - PwC Worldwide Tax Summaries, Bangladesh – Individual (last reviewed 31 Jul 2026)
 *  - Daily Star: Finance Bill passed, threshold Tk 4 lakh for FY2026-27
 *  - zakirzone.com / bdservicerules.info summaries of Finance Act 2026
 *  - The live etaxnbr.gov.bd e-return portal (two returns filed and checked in Oct/Nov 2026)
 */
(function (root) {
  'use strict';

  var RULES = {
    taxYear: '2026-2027',
    taxYearBn: '২০২৬-২৭',
    incomeYearBn: '১ জুলাই ২০২৫ – ৩০ জুন ২০২৬',
    incomeYearStart: '2025-07-01',
    incomeYearEnd: '2026-06-30',
    portalUrl: 'https://etaxnbr.gov.bd',
    helpline: '09643717171',

    // করমুক্ত আয়সীমা
    threshold: {
      general: 400000,
      womenOrSenior: 450000,      // নারী ও ৬৫ বছর বা তার বেশি
      disabledOrThirdGender: 525000,
      warWoundedFighter: 550000,  // গেজেটভুক্ত যুদ্ধাহত মুক্তিযোদ্ধা / আহত জুলাই যোদ্ধা
      parentOfDisabledExtra: 50000,
      seniorAge: 65,
      verified: true,
      source: 'PwC (FY 2025/26 and 2026/27), Finance Act 2026, confirmed by portal results'
    },

    // করের ধাপ (করমুক্ত সীমার পরের আয়ের উপর)
    slabs: [
      { width: 300000, rate: 0.10 },
      { width: 400000, rate: 0.15 },
      { width: 500000, rate: 0.20 },
      { width: 2000000, rate: 0.25 },
      { width: Infinity, rate: 0.30 }
    ],

    // ন্যূনতম কর: শুধু যখন মোট আয় করমুক্ত সীমার বেশি
    minimumTax: {
      existing: 5000,
      newTaxpayer: 1000,
      onlyAboveThreshold: true,
      verified: false,
      source: 'PwC says flat Tk 5,000 (new taxpayer Tk 1,000); one summary says 5,000/4,000/3,000 by area. Portal showed 0 below threshold.'
    },

    // চাকরির আয়
    employment: {
      privateExemptFraction: 1 / 3,
      privateExemptCap: 500000,
      verified: true,
      // সরকারি বেতন স্কেল: মূল বেতন, উৎসব ভাতা, বকেয়া ও নববর্ষ ভাতা করযোগ্য; বাকি ভাতা করমুক্ত
      govtTaxableParts: ['basic', 'festival', 'arrear', 'noboborsho'],
      govtVerified: false,
      govtSource: 'Sixth Schedule Part 1 (as understood); not checked against the 2026 text'
    },

    // গৃহসম্পত্তি (বাড়িভাড়া)
    rent: {
      standardDeductionResidential: 0.25,
      standardDeductionCommercial: 0.30,
      verified: true,
      source: 'PwC: 25% non-commercial, 30% commercial, plus loan interest, insurance, taxes'
    },

    // মূলধনী মুনাফা
    capitalGains: {
      listedShareExemptUpTo: 5000000,
      listedShareRate: 0.15,
      longTermRate: 0.15,
      longTermYears: 5,
      verified: false,
      source: 'PwC: listed share gains exempt up to Tk 50 lakh; >5 years: higher of 15% or tax at registration'
    },

    // বিনিয়োগজনিত কর রেয়াত: তিনটির মধ্যে যেটা কম
    rebate: {
      incomeFraction: 0.03,
      investmentFraction: 0.10,
      cap: 750000,
      caps: { dps: 120000 },
      verified: false,
      source: 'PwC + bdtax: 10% of investment (some summaries still say 15%), 3% of income, cap 7.5 lakh (some say 10 lakh)'
    },

    // নিট সম্পদের উপর সারচার্জ (কর এর উপর %)
    netWealthSurcharge: [
      { above: 500000000, rate: 0.35 },
      { above: 200000000, rate: 0.30 },
      { above: 100000000, rate: 0.20 },
      { above: 40000000, rate: 0.10 }
    ],
    surchargeMultipleCars: 0.10,

    // রিটার্ন জমার সময় অনুযায়ী ছাড় বা বাড়তি কর
    timing: {
      // month: 1-12 (জানুয়ারি = 1)
      incentive: { months: [7, 8, 9], rate: 0.05, max: 25000 },
      additional: [
        { months: [1, 2, 3], rate: 0.02, min: 3000 },
        { months: [4, 5, 6], rate: 0.05, min: 5000 }
      ],
      verified: false,
      source: 'PwC + NBR press: Jul–Sep 5% rebate (max 25k); Oct–Dec none; Jan–Mar +2% (min 3k); Apr–Jun +5% (min 5k). One guide still cites 30 November as tax day.'
    },

    // IT-10B (সম্পদ বিবরণী) বাধ্যতামূলক হয় যখন
    it10bMandatory: {
      grossWealthAbove: 5000000,
      reasons: ['সরকারি কর্মচারী', 'মোট সম্পদ ৫০ লাখ টাকার বেশি', 'গাড়ি আছে', 'সিটি কর্পোরেশনে বাড়ি/ফ্ল্যাটে বিনিয়োগ', 'বিদেশে সম্পদ', 'কোম্পানির শেয়ারহোল্ডার পরিচালক']
    },

    // পোর্টালের "Location of Main Source of Income" ড্রপডাউন
    locations: [
      { id: 'dhaka_north', bn: 'ঢাকা উত্তর সিটি কর্পোরেশন', portal: 'Dhaka North City Corporation' },
      { id: 'dhaka_south', bn: 'ঢাকা দক্ষিণ সিটি কর্পোরেশন', portal: 'Dhaka South City Corporation' },
      { id: 'chattogram', bn: 'চট্টগ্রাম সিটি কর্পোরেশন', portal: 'Chattogram City Corporation' },
      { id: 'other_city', bn: 'অন্য কোনো সিটি কর্পোরেশন', portal: 'আপনার সিটি কর্পোরেশনের নাম (তালিকা থেকে)' },
      { id: 'other', bn: 'সিটি কর্পোরেশনের বাইরে', portal: 'Other Area (তালিকায় যে নাম আছে)' }
    ]
  };

  root.TAX_RULES = RULES;
  if (typeof module !== 'undefined' && module.exports) module.exports = RULES;
})(typeof window !== 'undefined' ? window : globalThis);
