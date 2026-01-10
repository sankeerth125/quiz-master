import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Phone, MapPin } from "lucide-react";

export default function Contact() {
  return (
    <div className="space-y-6 md:space-y-8 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold">Contact Us</h1>
        <p className="text-muted-foreground mt-1 text-sm md:text-base">
          Have questions? We're here to help.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Get in Touch</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-4">
            <div className="bg-primary/10 p-2 rounded-lg">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-medium">Email</h3>
              <p className="text-muted-foreground text-sm">support@quizmaster.com</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="bg-primary/10 p-2 rounded-lg">
              <Phone className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-medium">Phone</h3>
              <p className="text-muted-foreground text-sm">+91 1234 567 890</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="bg-primary/10 p-2 rounded-lg">
              <MapPin className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-medium">Address</h3>
              <p className="text-muted-foreground text-sm">
                123 Education Street<br />
                Mumbai, Maharashtra 400001<br />
                India
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Support Hours</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Monday - Friday: 9:00 AM - 6:00 PM IST<br />
            Saturday: 10:00 AM - 4:00 PM IST<br />
            Sunday: Closed
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
