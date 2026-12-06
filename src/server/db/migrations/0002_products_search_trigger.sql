CREATE OR REPLACE FUNCTION products_update_search_vector()
RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', unaccent(coalesce(NEW.name, ''))), 'A') ||
    setweight(to_tsvector('simple', unaccent(coalesce(array_to_string(NEW.tags, ' '), ''))), 'B') ||
    setweight(to_tsvector('simple', unaccent(coalesce(NEW.short_description, ''))), 'C') ||
    setweight(to_tsvector('simple', unaccent(coalesce(NEW.description, ''))), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_products_search_vector ON products;
--> statement-breakpoint
CREATE TRIGGER trg_products_search_vector
BEFORE INSERT OR UPDATE OF name, tags, short_description, description
ON products
FOR EACH ROW
EXECUTE PROCEDURE products_update_search_vector();
