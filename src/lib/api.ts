const BASE = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

export const api = {
  createInvoice: (data: Record<string, unknown>) =>
    request("/invoices", { method: "POST", body: JSON.stringify(data) }),

  getInvoices: (owner: string) =>
    request(`/invoices?owner=${encodeURIComponent(owner)}`),

  getInvoice: (id: string, caller?: string) =>
    request(`/invoices/${id}${caller ? `?caller=${encodeURIComponent(caller)}` : ""}`),

  updateInvoice: (id: string, data: Record<string, unknown>) =>
    request(`/invoices/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  getMarketplace: () => request("/marketplace"),

  uploadFile: async (invoiceId: string, formData: FormData) => {
    const res = await fetch(`${BASE}/invoices/${invoiceId}/files`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || res.statusText);
    }
    return res.json();
  },

  getFiles: (invoiceId: string) =>
    request(`/invoices/${invoiceId}/files`),
};
