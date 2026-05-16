import React from 'react';
import { motion } from 'framer-motion';
import { 
  GraduationCap, BookOpen, Atom, 
  Brain, Lightbulb, Pencil, 
  School, Microscope, Telescope, 
  Keyboard 
} from 'lucide-react';

const icons = [
  GraduationCap, BookOpen, Atom, 
  Brain, Lightbulb, Pencil, 
  School, Microscope, Telescope, 
  Keyboard
];

const BackgroundParticles = () => {
  // Create an array of 15-20 particles with random properties
  const particles = Array.from({ length: 18 }).map((_, i) => ({
    id: i,
    Icon: icons[i % icons.length],
    size: Math.random() * 30 + 20, // 20px to 50px
    initialX: Math.random() * 100, // 0vw to 100vw
    initialY: Math.random() * 100, // 0vh to 100vh
    duration: Math.random() * 15 + 15, // 15s to 30s
    delay: Math.random() * 5, // 0s to 5s
    opacity: Math.random() * 0.05 + 0.02, // 2% to 7% (very subtle)
    rotation: Math.random() * 360,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden pointer-events-none select-none">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          initial={{ 
            x: `${particle.initialX}vw`, 
            y: `${particle.initialY}vh`, 
            rotate: particle.rotation,
            opacity: 0 
          }}
          animate={{ 
            x: [
              `${particle.initialX}vw`, 
              `${(particle.initialX + 10) % 100}vw`, 
              `${(particle.initialX - 10 + 100) % 100}vw`, 
              `${particle.initialX}vw`
            ],
            y: [
              `${particle.initialY}vh`, 
              `${(particle.initialY + 10) % 100}vh`, 
              `${(particle.initialY - 10 + 100) % 100}vh`, 
              `${particle.initialY}vh`
            ],
            rotate: [particle.rotation, particle.rotation + 90, particle.rotation - 90, particle.rotation],
            opacity: particle.opacity,
          }}
          transition={{ 
            duration: particle.duration, 
            repeat: Infinity, 
            ease: "linear",
            delay: particle.delay
          }}
          className="absolute"
          style={{ color: 'rgba(255, 255, 255, 1)' }}
        >
          <particle.Icon size={particle.size} strokeWidth={1} />
        </motion.div>
      ))}
      
      {/* Subtle Ambient Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/5 blur-[150px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-600/5 blur-[150px] rounded-full" />
    </div>
  );
};

export default BackgroundParticles;
