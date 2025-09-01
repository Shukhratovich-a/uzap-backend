import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CatalogQueryService } from "../services/catalog-query.service";

@ApiTags("catalog-public")
@Controller("catalog/public")
export class CatalogPublicController {
  constructor(private readonly q: CatalogQueryService) {}

  // GET /catalog/public/tree?lang=en
  @ApiOperation({ summary: "Category tree with i18n" })
  @Get("tree")
  getTree(@Query("lang") lang = "en") {
    return this.q.getTree(lang);
  }

  // GET /catalog/public/products?lang=en&subcategoryId=...&brandCode=siemens&q=3SB&offset=0&limit=20
  @ApiOperation({ summary: "Category tree with i18n" })
  @Get("products")
  listProducts(
    @Query("lang") lang = "en",
    @Query("subcategoryId") subcategoryId?: string,
    @Query("brandCode") brandCode?: string,
    @Query("q") q?: string,
    @Query("offset") offset = "0",
    @Query("limit") limit = "20"
  ) {
    return this.q.listProducts({
      lang,
      subcategoryId,
      brandCode,
      q,
      offset: Number(offset) || 0,
      limit: Math.min(Math.max(Number(limit) || 20, 1), 200),
    });
  }

  // GET /catalog/public/products/:id?lang=en
  @ApiOperation({ summary: "Category tree with i18n" })
  @Get("products/:id")
  getProduct(@Param("id") id: string, @Query("lang") lang = "en") {
    return this.q.getProduct(id, lang);
  }
}
