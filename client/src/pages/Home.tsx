import { useNamespaces } from "@/hooks/use-namespaces";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Book, Layers, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: namespaces, isLoading } = useNamespaces();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl md:rounded-3xl bg-gradient-to-br from-primary to-indigo-700 text-primary-foreground p-6 md:p-16 shadow-xl shadow-indigo-500/20">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1557683311-eac922347aa1?w=1200&h=600&fit=crop')] opacity-10 mix-blend-overlay bg-cover bg-center" />
        <div className="relative z-10 max-w-2xl space-y-4 md:space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-xs font-medium text-white/90">
            <Sparkles className="w-3 h-3" />
            <span>Master your exams today</span>
          </div>
          <h1 className="text-2xl sm:text-4xl md:text-6xl font-display font-bold leading-tight">
            Elevate Your Learning Journey
          </h1>
          <p className="text-sm sm:text-lg md:text-xl text-primary-foreground/80 leading-relaxed">
            Access premium mock tests, practice in real exam conditions, and get detailed analytics to improve your score.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap gap-3 md:gap-4 pt-2 md:pt-4">
            <Button size="default" className="font-semibold w-full sm:w-auto" variant="secondary" asChild>
              <Link href="/dashboard">Get Started</Link>
            </Button>
            <Button size="default" variant="outline" className="bg-transparent border-white/30 text-white hover:bg-white/10 w-full sm:w-auto" asChild>
              <a href="#categories">Explore Categories</a>
            </Button>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section id="categories" className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold font-display">Exam Categories</h2>
            <p className="text-muted-foreground mt-1">Select a category to view available mock sets.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        ) : (
          <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {namespaces?.map((namespace) => (
              <motion.div key={namespace.id} variants={item}>
                <Link href={`/namespace/${namespace.id}`}>
                  <div className="group cursor-pointer h-full">
                    <Card className="h-full border-border/50 bg-card hover:border-primary/50 hover:shadow-lg transition-all duration-300">
                      <CardHeader>
                        <div className="mb-4 w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-300">
                          <Layers className="w-6 h-6" />
                        </div>
                        <CardTitle className="text-xl group-hover:text-primary transition-colors">
                          {namespace.name}
                        </CardTitle>
                        <CardDescription className="line-clamp-2">
                          {namespace.description || "Explore mock tests in this category."}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center text-sm text-primary font-medium mt-auto">
                          View Mock Sets <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </Link>
              </motion.div>
            ))}
            
            {namespaces?.length === 0 && (
              <div className="col-span-full text-center py-12 bg-muted/30 rounded-2xl border border-dashed border-muted-foreground/20">
                <Book className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium">No categories found</h3>
                <p className="text-muted-foreground">Check back later for new content.</p>
              </div>
            )}
          </motion.div>
        )}
      </section>
    </div>
  );
}
