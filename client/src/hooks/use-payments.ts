import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// Mock Razorpay type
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
      // 1. Create Order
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
      
      const orderData = api.payments.createOrder.responses[200].parse(await res.json());

      // 2. Open Razorpay (Simulated if no key provided, handled by dummy component in this demo mostly)
      // For this implementation, we will assume standard flow.
      return new Promise((resolve, reject) => {
        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: "Quiz Platform",
          description: "Mock Set Purchase",
          order_id: orderData.orderId,
          handler: async function (response: any) {
             // 3. Verify Payment
             try {
               const verifyRes = await fetch(api.payments.verify.path, {
                 method: api.payments.verify.method,
                 headers: { "Content-Type": "application/json" },
                 body: JSON.stringify({
                   razorpay_order_id: response.razorpay_order_id,
                   razorpay_payment_id: response.razorpay_payment_id,
                   razorpay_signature: response.razorpay_signature,
                   mockSetId
                 }),
                 credentials: "include",
               });

               if (!verifyRes.ok) throw new Error("Payment verification failed");
               const result = await verifyRes.json();
               resolve(result);
             } catch (err) {
               reject(err);
             }
          },
          prefill: {
            name: "User",
            email: "user@example.com",
          },
          theme: {
            color: "#3399cc"
          }
        };

        if (window.Razorpay) {
            const rzp1 = new window.Razorpay(options);
            rzp1.open();
        } else {
            reject(new Error("Razorpay SDK not loaded"));
        }
      });
    },
    onSuccess: () => {
      toast({ title: "Purchase Successful", description: "You can now schedule this exam." });
      queryClient.invalidateQueries({ queryKey: [api.schedules.list.path] }); // Invalidate potentially relevant queries
    },
    onError: (error: Error) => {
      toast({ title: "Purchase Failed", description: error.message, variant: "destructive" });
    }
  });
}
