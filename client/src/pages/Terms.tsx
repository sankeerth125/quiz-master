import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Terms() {
  return (
    <div className="space-y-6 md:space-y-8 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold">Terms and Conditions</h1>
        <p className="text-muted-foreground mt-1 text-sm md:text-base">
          Please read these terms carefully before using our platform.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>1. Acceptance of Terms</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            By accessing and using QuizMaster, you accept and agree to be bound by the terms and provisions of this agreement. If you do not agree to abide by these terms, please do not use this service.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Use of Service</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            QuizMaster provides online mock tests and exam preparation services. You agree to use the platform only for lawful purposes and in accordance with these Terms.
          </p>
          <p>
            You are responsible for maintaining the confidentiality of your account and password and for restricting access to your computer. You agree to accept responsibility for all activities that occur under your account.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Exam Conduct</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            During examinations, you must not engage in any form of cheating, including but not limited to:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Switching tabs or windows during the exam</li>
            <li>Using unauthorized materials or assistance</li>
            <li>Sharing exam content with others</li>
            <li>Attempting to bypass proctoring measures</li>
          </ul>
          <p>
            Violation of exam conduct rules may result in immediate termination of your exam and forfeiture of your payment.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>4. Payment Terms</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            All payments are processed in Indian Rupees (INR) through our secure payment gateway. Prices for mock tests are displayed at the time of purchase.
          </p>
          <p>
            By making a purchase, you authorize us to charge your selected payment method for the total amount of your order.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>5. Intellectual Property</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            All content on QuizMaster, including questions, answers, explanations, and other materials, is the property of QuizMaster and is protected by copyright laws. You may not reproduce, distribute, or create derivative works without our express written permission.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>6. Limitation of Liability</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            QuizMaster shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the service.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>7. Changes to Terms</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm space-y-3">
          <p>
            We reserve the right to modify these terms at any time. Changes will be effective immediately upon posting to the website. Your continued use of the service after any changes indicates your acceptance of the new terms.
          </p>
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-xs text-center">
        Last updated: January 2026
      </p>
    </div>
  );
}
