import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { createListing } from "@/app/module-actions";

export default async function MarketPage() {
  const supabase = await createClient();
  const { data: listings } = await supabase.from("market_listings").select("id,title,description,price,currency").order("created_at", { ascending: false });
  return (
    <ModulePage active="/market" title="Marketplace" description="List items and browse community listings.">
      <form className="auth-form" action={createListing}>
        <div className="field"><label htmlFor="title">Title</label><input id="title" name="title" required /></div>
        <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" required /></div>
        <div className="field"><label htmlFor="price">Price</label><input id="price" name="price" type="number" step="0.01" required /></div>
        <button className="btn" type="submit">Add listing</button>
      </form>
      <div className="grid" style={{ marginTop: "2rem" }}>
        {listings?.map((item) => <article className="tile" key={item.id}><h3>{item.title}</h3><p>{item.description}</p><strong>{item.currency} {item.price}</strong></article>)}
      </div>
    </ModulePage>
  );
}
