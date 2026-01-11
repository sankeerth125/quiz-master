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
    Razorpay: any;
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

      return new Promise((resolve, reject) => {
        if (!window.Razorpay) {
          reject(new Error("Razorpay SDK not loaded. Please refresh the page."));
          return;
        }

        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: "Quiz Master",
          description: "Mock Test Purchase",
          order_id: orderData.orderId,
          handler: async function (response: any) {
            try {
              const verifyRes = await fetch(api.payments.verify.path, {
                method: api.payments.verify.method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: orderData.orderId,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpaySignature: response.razorpay_signature,
                  mockSetId
                }),
                credentials: "include",
              });

              if (!verifyRes.ok) {
                reject(new Error("Payment verification failed"));
                return;
              }
              const verifyResult = await verifyRes.json();
              resolve(verifyResult);
            } catch (err) {
              reject(err);
            }
          },
          modal: {
            ondismiss: function () {
              reject(new Error("Payment cancelled"));
            }
          },
          theme: {
            color: "#6366f1"
          }
        };

        const razorpay = new window.Razorpay(options);
        razorpay.on("payment.failed", function (response: any) {
          reject(new Error(response.error.description || "Payment failed"));
        });
        razorpay.open();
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
