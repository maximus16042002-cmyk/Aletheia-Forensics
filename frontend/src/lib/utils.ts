import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatAnalystName(uuid: string | null | undefined): string {
  if (!uuid) return "Unassigned";
  // Deterministic fake name based on UUID for demo purposes since we don't have a /users endpoint
  const firstNames = ["James", "Sarah", "Michael", "Emma", "David", "Elena", "Robert", "Sophia"];
  const lastNames = ["Miller", "Vance", "Chen", "Smith", "Johnson", "Davis", "Wilson", "Taylor"];
  
  // Use sum of char codes to pick a name
  let sum = 0;
  for (let i = 0; i < uuid.length; i++) {
    sum += uuid.charCodeAt(i);
  }
  
  const first = firstNames[sum % firstNames.length];
  const last = lastNames[(sum * 13) % lastNames.length];
  
  return `Investigator ${first[0]}. ${last}`;
}

export function formatBytes(bytes: number | string, decimals = 2): string {
  const num = typeof bytes === "string" ? parseFloat(bytes) : bytes;
  if (!+num || isNaN(num)) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(num) / Math.log(k));
  return `${parseFloat((num / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

