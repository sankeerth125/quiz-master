import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function usePurchases() {
  return useQuery({
    queryKey: [api.purchases.list.path],
    queryFn: async () => {
      const res = await fetch(api.purchases.list.path, { credentials: "include" });
      if (!res.ok) return [];
      return await res.json() as Array<{ mockSetId: number }>;
    },
  });
}

declare global {
  interface Window {
    Cashfree: any;
  }
}

export function usePurchaseMockSet() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (mockSetId: number) => {
      const res = await fetch(api.payments.createOrder.path, {
        method: api.payments.createOrder.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mockSetId }),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 401) throw new Error("Please log in to purchase.");
        throw new Error("Failed to initiate purchase");
      }
      
      const orderData = await res.json();

      // Free purchase - verify immediately
      if (orderData.orderId.startsWith("free_") || orderData.orderId.startsWith("order_sim_")) {
        const verifyRes = await fetch(api.payments.verify.path, {
          method: api.payments.verify.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: orderData.orderId,
            mockSetId
          }),
          credentials: "include",
        });

        if (!verifyRes.ok) throw new Error("Purchase verification failed");
        return await verifyRes.json();
      }

      // Cashfree payment flow
      return new Promise((resolve, reject) => {
        if (!window.Cashfree) {
          reject(new Error("Cashfree SDK not loaded. Please refresh the page."));
          return;
        }

        const cashfree = window.Cashfree({
          mode: import.meta.env.PROD ? "production" : "sandbox"
        });

        const checkoutOptions = {
          paymentSessionId: orderData.paymentSessionId,
          redirectTarget: "_modal"
        };

        cashfree.checkout(checkoutOptions).then(async (result: any) => {
          if (result.error) {
            reject(new Error(result.error.message || "Payment failed"));
            return;
          }
          
          if (result.redirect) {
            return;
          }
          
          if (result.paymentDetails) {
            try {
              const verifyRes = await fetch(api.payments.verify.path, {
                method: api.payments.verify.method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: orderData.orderId,
                  mockSetId
                }),
                credentials: "include",
              });

              if (!verifyRes.ok) throw new Error("Payment verification failed");
              const verifyResult = await verifyRes.json();
              resolve(verifyResult);
            } catch (err) {
              reject(err);
            }
          }
        }).catch((err: any) => {
          reject(new Error(err.message || "Payment failed"));
        });
      });
    },
    onSuccess: () => {
      toast({ title: "Purchase Successful", description: "You can now schedule this exam." });
      queryClient.invalidateQueries({ queryKey: [api.schedules.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.purchases.list.path] });
    },
    onError: (error: Error) => {
      toast({ title: "Purchase Failed", description: error.message, variant: "destructive" });
    }
  });
}
