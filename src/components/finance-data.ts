export const formatIDR = (value: number, currency = "IDR") => {
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(value);
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatDateID = (dateStr: string) => {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${String(day).padStart(2, "0")} ${months[month - 1] ?? ""} ${year}`;
};

export const formatMonthID = (monthStr: string) => {
  const [yearStr, monthPart] = monthStr.split("-");
  const monthIdx = Number(monthPart) - 1;
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return monthStr;
  return `${months[monthIdx]} ${yearStr}`;
};
