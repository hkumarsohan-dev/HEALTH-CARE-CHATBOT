import { Info, Activity, ShieldCheck, Languages, BrainCircuit } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";

export default function AboutPage() {
  const features = [
    {
      icon: Languages,
      title: "Multi-Lingual Support",
      description: "Intelligent language detection and response capabilities to serve patients from diverse backgrounds."
    },
    {
      icon: BrainCircuit,
      title: "Advanced AI Core",
      description: "Powered by Google's Gemini models for deep understanding of medical context and terminology."
    },
    {
      icon: ShieldCheck,
      title: "Safety First",
      description: "Strict guardrails ensure responses are safe, informational, and always prioritize professional medical consultation."
    },
    {
      icon: Activity,
      title: "Health Focused",
      description: "Specialized system instructions specifically tuned for healthcare, wellness, and symptom information."
    }
  ];

  return (
    <div className="flex-1 bg-slate-50 overflow-y-auto custom-scrollbar">
      <div className="max-w-5xl mx-auto px-6 py-12 md:py-20 space-y-12">
        
        {/* Header Section */}
        <div className="text-center space-y-6 max-w-3xl mx-auto">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="w-20 h-20 bg-white rounded-2xl shadow-xl flex items-center justify-center mx-auto mb-8 border border-primary/10"
          >
            <Info className="w-10 h-10 text-primary" />
          </motion.div>
          
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-4xl md:text-5xl font-display font-bold text-foreground tracking-tight"
          >
            Multi-Lingual Healthcare Assistant
          </motion.h1>
          
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-xl text-muted-foreground leading-relaxed"
          >
            Bridging the gap in healthcare communication through advanced artificial intelligence.
          </motion.p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 gap-6 pt-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 + (index * 0.1) }}
            >
              <Card className="h-full border-border/60 shadow-sm hover:shadow-md transition-all duration-300 hover:border-primary/30">
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                    <feature.icon className="w-6 h-6" />
                  </div>
                  <CardTitle className="text-xl font-display">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tech Stack Info */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="bg-white rounded-2xl p-8 border border-border/60 shadow-sm mt-12"
        >
          <h3 className="text-lg font-semibold mb-4 text-foreground">Technology Stack</h3>
          <div className="flex flex-wrap gap-2">
            {["Node.js", "React", "TypeScript", "Google Gemini AI", "TailwindCSS", "Replit Integration", "PostgreSQL"].map((tech) => (
              <span key={tech} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm font-medium border border-slate-200">
                {tech}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <div className="text-center pt-12 border-t border-border/40">
          <p className="text-sm text-muted-foreground">
            © 2024 Healthcare Assistant Project. Created for educational purposes.
          </p>
        </div>
      </div>
    </div>
  );
}
