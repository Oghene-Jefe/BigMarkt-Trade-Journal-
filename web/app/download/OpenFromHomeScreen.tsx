"use client";

import { useEffect } from "react";

// iPhones open a home screen icon at the page it was added from, and people
// often add it from this one. Opened that way, go to the dashboard instead
// (which sends anyone signed out to the login page).
export default function OpenFromHomeScreen() {
  useEffect(() => {
    const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (iosStandalone || window.matchMedia("(display-mode: standalone)").matches) {
      window.location.replace("/dashboard");
    }
  }, []);
  return null;
}
