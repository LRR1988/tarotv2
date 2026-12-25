import { useMemo } from 'react';

export const ParticleBackground = () => {
    const particles = useMemo(() => {
        return Array.from({ length: 40 }).map((_, i) => ({
            id: i,
            left: (i * 37.31) % 100,
            size: 1 + (i % 3), // 1px to 4px
            duration: 15 + (i * 7 % 20), // 15s to 35s speed
            delay: i * 3.7 % 20, // 0s to 20s delay
            opacity: 0.1 + (i % 6) / 10
        }));
    }, []);

    return (
        <div className="particles-container" aria-hidden="true">
            {particles.map((p) => (
                <div
                    key={p.id}
                    className="particle"
                    style={{
                        left: `${p.left}%`,
                        width: `${p.size}px`,
                        height: `${p.size}px`,
                        animationDuration: `${p.duration}s`,
                        animationDelay: `-${p.delay}s`, // Negative delay to start mid-animation
                    }}
                />
            ))}
        </div>
    );
};
