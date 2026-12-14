export type TokrieLocale = "en" | "hi";

export const LOCALE_COOKIE = "tr_locale";
export const LOCALE_STORAGE_KEY = "tokrie:locale";

export function parseLocale(raw: string | undefined | null): TokrieLocale {
  return raw === "hi" ? "hi" : "en";
}

export interface TokrieDictionary {
  nav: {
    home: string;
    shop: string;
    categories: string;
    allCategories: string;
    browseCategories: string;
    sellers: string;
    sellWithUs: string;
    about: string;
    wishlist: string;
    cart: string;
    notifications: string;
    account: string;
    orders: string;
    signIn: string;
    createAccount: string;
    newsletter: string;
  };
  pincode: {
    heading: string;
    placeholder: string;
    check: string;
    eta: string;
    shipping: string;
    cod: string;
    prepaid: string;
  };
  footer: {
    taglineDesc: string;
    exploreTab: string;
    careTab: string;
    blocksTab: string;
    categoriesHeading: string;
    marketplaceHeading: string;
    stayInLoop: string;
    stayInLoopDesc: string;
    shopByBlock: string;
    localSellers: string;
    sellWithUs: string;
    aboutUs: string;
    faq: string;
    shippingPolicy: string;
    returnPolicy: string;
    privacyPolicy: string;
    terms: string;
    contactUs: string;
  };
}

export const TR_DICT: Record<TokrieLocale, TokrieDictionary> = {
  en: {
    nav: {
      home: "Home",
      shop: "Shop",
      categories: "Categories",
      allCategories: "All categories",
      browseCategories: "Browse Categories",
      sellers: "Local Sellers",
      sellWithUs: "Sell With Us",
      about: "About Us",
      wishlist: "Wishlist",
      cart: "Cart",
      notifications: "Notifications",
      account: "My Account",
      orders: "My Orders",
      signIn: "Sign in",
      createAccount: "Create Account",
      newsletter: "Updates & Newsletter",
    },
    pincode: {
      heading: "Check Delivery Availability",
      placeholder: "Enter 6-digit PIN code",
      check: "Check",
      eta: "Estimated delivery",
      shipping: "Standard shipping",
      cod: "Cash on Delivery available",
      prepaid: "Prepaid only",
    },
    footer: {
      taglineDesc:
        "Made in Ramgarh. Found on Tokrie. Connecting verified SHGs, artisans, FPOs, and producers across Ramgarh district with shoppers everywhere.",
      exploreTab: "Explore & Categories",
      careTab: "Buyer Care & Policies",
      blocksTab: "6 Ramgarh Blocks",
      categoriesHeading: "Categories",
      marketplaceHeading: "Marketplace & Buyer Care",
      stayInLoop: "Stay in the loop",
      stayInLoopDesc:
        "Receive updates when new verified Ramgarh producers and seasonal harvests go live.",
      shopByBlock: "Shop across Ramgarh blocks",
      localSellers: "Local Sellers",
      sellWithUs: "Sell With Us",
      aboutUs: "About Us",
      faq: "FAQ",
      shippingPolicy: "Shipping Policy",
      returnPolicy: "Return Policy",
      privacyPolicy: "Privacy Policy",
      terms: "Terms & Conditions",
      contactUs: "Contact Us",
    },
  },
  hi: {
    nav: {
      home: "होम",
      shop: "खरीदारी",
      categories: "श्रेणियाँ",
      allCategories: "सभी श्रेणियाँ",
      browseCategories: "श्रेणियाँ देखें",
      sellers: "स्थानीय विक्रेता",
      sellWithUs: "हमारे साथ बेचें",
      about: "हमारे बारे में",
      wishlist: "पसंदीदा",
      cart: "टोकरी",
      notifications: "सूचनाएँ",
      account: "मेरा खाता",
      orders: "मेरे ऑर्डर",
      signIn: "लॉग इन",
      createAccount: "नया खाता",
      newsletter: "अपडेट और न्यूज़लेटर",
    },
    pincode: {
      heading: "डिलीवरी उपलब्धता जांचें",
      placeholder: "6 अंकों का पिन कोड डालें",
      check: "जांचें",
      eta: "अनुमानित डिलीवरी",
      shipping: "डिलीवरी शुल्क",
      cod: "कैश ऑन डिलीवरी उपलब्ध",
      prepaid: "केवल ऑनलाइन भुगतान",
    },
    footer: {
      taglineDesc:
        "रामगढ़ में निर्मित, टोकरी पर उपलब्ध। रामगढ़ जिले के सत्यापित स्वयं सहायता समूहों, कारीगरों और किसानों को खरीदारों से जोड़ता है।",
      exploreTab: "खरीदारी और श्रेणियाँ",
      careTab: "सहायता और नीतियाँ",
      blocksTab: "रामगढ़ के 6 प्रखंड",
      categoriesHeading: "श्रेणियाँ",
      marketplaceHeading: "बाज़ार और सहायता",
      stayInLoop: "ताज़ा जानकारी पाएँ",
      stayInLoopDesc:
        "नए सत्यापित रामगढ़ उत्पादकों और मौसमी उत्पादों की जानकारी सीधे प्राप्त करें।",
      shopByBlock: "रामगढ़ के प्रखंडों से खरीदें",
      localSellers: "स्थानीय विक्रेता",
      sellWithUs: "विक्रेता बनें",
      aboutUs: "हमारे बारे में",
      faq: "सामान्य प्रश्न",
      shippingPolicy: "शिपिंग नीति",
      returnPolicy: "वापसी नीति",
      privacyPolicy: "गोपनीयता नीति",
      terms: "नियम एवं शर्तें",
      contactUs: "संपर्क करें",
    },
  },
};
