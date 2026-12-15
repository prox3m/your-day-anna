(function () {
  "use strict";

  function parseDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function daysBetween(start, end) {
    const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
    const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
    return Math.max(0, Math.floor((endUtc - startUtc) / 86400000));
  }

  function addMonthsClamped(date, months) {
    const result = new Date(date.getFullYear(), date.getMonth() + months, 1);
    const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
    result.setDate(Math.min(date.getDate(), lastDay));
    return result;
  }

  function calendarDifference(start, end) {
    let years = end.getFullYear() - start.getFullYear();
    let anniversary = addMonthsClamped(start, years * 12);
    if (anniversary > end) {
      years -= 1;
      anniversary = addMonthsClamped(start, years * 12);
    }

    let months = (end.getFullYear() - anniversary.getFullYear()) * 12 + end.getMonth() - anniversary.getMonth();
    let monthPoint = addMonthsClamped(anniversary, months);
    if (monthPoint > end) {
      months -= 1;
      monthPoint = addMonthsClamped(anniversary, months);
    }

    const days = daysBetween(monthPoint, end);
    return { years, months, days };
  }

  function plural(value, forms) {
    const mod10 = value % 10;
    const mod100 = value % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
    return forms[2];
  }

  function renderCounter() {
    const config = window.SITE_CONFIG || {};
    const start = parseDate(config.relationshipStartDate || "2025-05-21");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const total = document.getElementById("total-days");
    const calendar = document.getElementById("calendar-counter");
    if (!total || !calendar) return;

    if (today < start) {
      total.textContent = "0";
      calendar.textContent = "Наша история скоро начнётся";
      return;
    }

    const elapsedDays = daysBetween(start, today);
    const difference = calendarDifference(start, today);
    total.textContent = elapsedDays.toLocaleString("ru-RU");

    const parts = [];
    if (difference.years > 0) parts.push(`${difference.years} ${plural(difference.years, ["год", "года", "лет"])}`);
    if (difference.months > 0) parts.push(`${difference.months} ${plural(difference.months, ["месяц", "месяца", "месяцев"])}`);
    if (difference.days > 0 || parts.length === 0) parts.push(`${difference.days} ${plural(difference.days, ["день", "дня", "дней"])}`);
    calendar.textContent = parts.join(", ");
  }

  document.addEventListener("DOMContentLoaded", renderCounter);
})();
