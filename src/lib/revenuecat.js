import Purchases from "@revenuecat/purchases-js";

let isInitialized = false;

// Initialize RevenueCat
export const initializeRevenueCat = async (userId) => {
  if (isInitialized) return;
  
  try {
    const apiKey = import.meta.env.VITE_REVENUECAT_API_KEY || "YOUR_REVENUECAT_API_KEY";
    await Purchases.configure(apiKey, userId);
    isInitialized = true;
  } catch (error) {
    console.error("RevenueCat initialization failed:", error);
    throw error;
  }
};

// Check subscription status
export const checkEntitlements = async () => {
  if (!isInitialized) return { isPro: false, isEnterprise: false, deviceLimit: 5 };
  
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return {
      isPro: customerInfo.entitlements.active["pro"] !== undefined,
      isEnterprise: customerInfo.entitlements.active["enterprise"] !== undefined,
      deviceLimit: getDeviceLimit(customerInfo)
    };
  } catch (error) {
    console.error("RevenueCat entitlement check failed:", error);
    return { isPro: false, isEnterprise: false, deviceLimit: 5 };
  }
};

// Get device limits based on subscription
const getDeviceLimit = (customerInfo) => {
  if (customerInfo.entitlements.active["enterprise"]) return Infinity;
  if (customerInfo.entitlements.active["pro"]) return 100;
  return 5; // Free tier
};

// Show paywall
export const getOfferings = async () => {
  if (!isInitialized) return null;
  
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current;
  } catch (error) {
    console.error("Failed to get offerings:", error);
    return null;
  }
};

// Purchase package
export const purchasePackage = async (pkg) => {
  if (!isInitialized) throw new Error("RevenueCat not initialized");
  
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return {
      isPro: customerInfo.entitlements.active["pro"] !== undefined,
      isEnterprise: customerInfo.entitlements.active["enterprise"] !== undefined
    };
  } catch (error) {
    if (error.userCancelled) {
      throw new Error("Purchase cancelled");
    }
    console.error("Purchase failed:", error);
    throw error;
  }
};

// Restore purchases
export const restorePurchases = async () => {
  if (!isInitialized) return { isPro: false, isEnterprise: false };
  
  try {
    const customerInfo = await Purchases.restorePurchases();
    return {
      isPro: customerInfo.entitlements.active["pro"] !== undefined,
      isEnterprise: customerInfo.entitlements.active["enterprise"] !== undefined
    };
  } catch (error) {
    console.error("Failed to restore purchases:", error);
    return { isPro: false, isEnterprise: false };
  }
};

// Get subscription tiers info
export const getSubscriptionTiers = () => {
  return {
    free: {
      name: "Free",
      price: "$0",
      deviceLimit: 5,
      features: ["Basic monitoring", "5 devices max", "Basic alerts"]
    },
    pro: {
      name: "Professional",
      price: "$29/month",
      deviceLimit: 100,
      features: [
        "Advanced analytics",
        "100 devices",
        "Custom alerts",
        "Firmware deployment",
        "Historical data"
      ]
    },
    enterprise: {
      name: "Enterprise",
      price: "$99/month",
      deviceLimit: "Unlimited",
      features: [
        "Unlimited devices",
        "API access",
        "Priority support",
        "Advanced security",
        "Custom integrations"
      ]
    }
  };
};