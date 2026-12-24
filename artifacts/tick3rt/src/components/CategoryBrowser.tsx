import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { categoryLabels, getPublishedEvents } from "@/lib/publishedEvents";

const CategoryBrowser = () => {
  const { data = [] } = useQuery({ queryKey: ["published-events"], queryFn: getPublishedEvents });
  const categories = Object.entries(categoryLabels).map(([slug, label]) => {
    const matches = data.filter(event => event.category === label);
    return { slug, label, count: matches.length, image: matches.find(event => event.image)?.image };
  }).filter(category => category.count > 0).sort((a, b) => b.count - a.count);
  if (!categories.length) return null;
  return (
    <section className="py-12 bg-background">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl font-bold text-foreground mb-6">Browse by Category</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/events?category=${cat.slug}`}
              className="group relative rounded-2xl overflow-hidden aspect-[4/3] block bg-primary"
            >
              {cat.image && <img
                src={cat.image}
                alt={cat.label}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <h3 className="text-white font-semibold text-sm md:text-base">{cat.label}</h3>
                <p className="text-white/60 text-xs mt-0.5">{cat.count} {cat.count === 1 ? "event" : "events"}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategoryBrowser;
