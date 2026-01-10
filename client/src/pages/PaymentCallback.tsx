import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@shared/routes";

export default function PaymentCallback() {
  const [, setLocation] = useLocation();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Verifying payment...");

  useEffect(() => {
    const verifyPayment = async () => {
      const params = new URLSearchParams(window.location.search);
      const orderId = params.get("order_id");
      const mockSetId = params.get("mockSetId");

      if (!orderId || !mockSetId) {
        setStatus("error");
        setMessage("Invalid payment callback");
        return;
      }

      try {
        const res = await fetch(api.payments.verify.path, {
          method: api.payments.verify.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            mockSetId: parseInt(mockSetId)
          }),
          credentials: "include",
        });

        if (res.ok) {
          setStatus("success");
          setMessage("Payment successful! You can now schedule your exam.");
        } else {
          const data = await res.json();
          setStatus("error");
          setMessage(data.message || "Payment verification failed");
        }
      } catch (error) {
        setStatus("error");
        setMessage("Failed to verify payment");
      }
    };

    verifyPayment();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6 flex flex-col items-center text-center">
          {status === "loading" && (
            <>
              <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
              <p className="text-lg">{message}</p>
            </>
          )}
          {status === "success" && (
            <>
              <CheckCircle className="w-12 h-12 text-green-500 mb-4" />
              <p className="text-lg font-medium text-green-700 dark:text-green-400 mb-4">{message}</p>
              <Button onClick={() => setLocation("/dashboard")} data-testid="button-go-dashboard">
                Go to Dashboard
              </Button>
            </>
          )}
          {status === "error" && (
            <>
              <XCircle className="w-12 h-12 text-red-500 mb-4" />
              <p className="text-lg font-medium text-red-700 dark:text-red-400 mb-4">{message}</p>
              <Button onClick={() => setLocation("/dashboard")} variant="outline" data-testid="button-back-dashboard">
                Back to Dashboard
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
