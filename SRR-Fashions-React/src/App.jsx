import ShopLinks from "./components/ShopLinks";
import { Boutique } from "./store";
import { useReveal } from "./hooks";
import { Header, Footer } from "./components/Navigation";
import { Campaign, Embroidery } from "./components/Campaign";
import { Categories, Collection } from "./components/Collection";
import Panel from "./components/Panel";

export default function App() {
  useReveal();
  return (
    <Boutique>
      <a href="#shop" className="skip">
        Skip to collection
      </a>
      <Header />
      <main>
        <Campaign />
        <ShopLinks />
        <Categories />
        <Collection />
        <Embroidery />
      </main>
      <Footer />
      <Panel />
    </Boutique>
  );
}
