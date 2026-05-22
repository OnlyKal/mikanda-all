import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { demarcheService, type Category, type DemarcheListItem } from '@/services/demarches';

export default function CategoryPage() {
  const { id } = useParams<{ id: string }>();
  const [category, setCategory] = useState<Category | null>(null);
  const [demarches, setDemarches] = useState<DemarcheListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      demarcheService.getCategory(Number(id)),
      demarcheService.getCategoryDemarches(Number(id)),
    ])
      .then(([catRes, demRes]) => {
        setCategory(catRes.data);
        const d = demRes.data;
        setDemarches(Array.isArray(d) ? d : (d as any).results ?? []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="page"><div className="loader"><div className="spinner" /><p>Chargement de la catégorie...</p></div></div>;
  if (!category) return <div className="page"><div className="empty-state"><p>Catégorie introuvable.</p><Link to="/" className="btn btn-primary">Retour à l’accueil</Link></div></div>;

  return (
    <div className="page category-page">
      <Link to="/" className="back-link">&larr; Retour</Link>
      <h1>{category.display_name}</h1>
      <p>{category.description}</p>

      <div className="card-grid">
        {demarches.map((d) => (
          <Link key={d.id} to={`/demarches/${d.id}`} className="card">
            <h3>{d.display_title}</h3>
            <p>{d.display_description}</p>
          </Link>
        ))}
      </div>

      {demarches.length === 0 && (
        <p className="no-results">Aucune démarche dans cette catégorie.</p>
      )}
    </div>
  );
}
