import { useState, useEffect } from "react";

export function useGreeting() {
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dayOfMonth = currentDate.getDate();
  const month = currentDate
    .toLocaleString("en-US", { month: "short" })
    .toUpperCase();

  const hour = currentDate.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return {
    dayOfMonth,
    month,
    greeting,
  };
}
