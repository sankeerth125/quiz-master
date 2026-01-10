import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function Refunds() {
  return (
    <div className="space-y-6 md:space-y-8 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold">Refunds and Cancellations</h1>
        <p className="text-muted-foreground mt-1 text-sm md:text-base">
          Our policy regarding refunds and order cancellations.
        </p>
      </div>

      <Card className="border-amber-500/50 bg-amber-500/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-sm">
              Please read our refund policy carefully before making a purchase. All sales are subject to the terms outlined below.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Refund Eligibility</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            Refunds may be issued under the following circumstances:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>
              <strong>Technical Issues:</strong> If you experience technical problems that prevent you from accessing or completing a purchased mock test, and our support team is unable to resolve the issue.
            </li>
            <li>
              <strong>Duplicate Payment:</strong> If you are charged multiple times for the same mock test due to a payment processing error.
            </li>
            <li>
              <strong>Service Unavailability:</strong> If the mock test you purchased becomes permanently unavailable before you have a chance to attempt it.
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Non-Refundable Situations</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            Refunds will NOT be issued in the following cases:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>You have already started or completed the mock test</li>
            <li>Your exam was terminated due to violation of exam conduct rules</li>
            <li>You missed your scheduled exam time</li>
            <li>You simply changed your mind after purchase</li>
            <li>You are dissatisfied with your exam performance or score</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>How to Request a Refund</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            To request a refund, please contact our support team at <strong>support@quizmaster.com</strong> with the following information:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Your registered email address</li>
            <li>Order/Transaction ID</li>
            <li>Mock test name</li>
            <li>Reason for refund request</li>
            <li>Any relevant screenshots or documentation</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Refund Processing</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            Once your refund request is approved:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Refunds will be processed within 7-10 business days</li>
            <li>The refund will be credited to the original payment method</li>
            <li>You will receive an email confirmation once the refund is processed</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cancellation Policy</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            <strong>Scheduled Exams:</strong> You may cancel a scheduled exam up to 1 hour before the scheduled start time. After cancellation, you can reschedule the exam at a later time without additional charges.
          </p>
          <p>
            <strong>Purchases:</strong> Once a purchase is completed, it cannot be cancelled. However, you may be eligible for a refund under the conditions mentioned above.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact Us</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          <p>
            For any questions regarding refunds or cancellations, please contact us at:
          </p>
          <p className="mt-2">
            Email: <strong>support@quizmaster.com</strong><br />
            Phone: <strong>+91 1234 567 890</strong>
          </p>
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-xs text-center">
        Last updated: January 2026
      </p>
    </div>
  );
}
