import { useUiCopy } from "@/components/mekong/use-ui-copy";
import { UI_COPY } from "@/lib/mekong/ui-copy";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMekong } from "./context";
export function AdminPagination({
  page,
  total,
  onPage,
  pending = false,
  pageSize = 25,
}: {
  page: number;
  total: number;
  onPage: (page: number) => void;
  pending?: boolean;
  pageSize?: number;
}) {
 const uiCopy = useUiCopy();

  const { language } = useMekong();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="founder-pagination">
      <span>
        {total} {language === "en" ? uiCopy.u_6e90be127a : uiCopy.u_6e90be127a} · {language === "en" ? "Page" : "Trang"}{" "}
        {page + 1}/{pages}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={language === "en" ? uiCopy.u_d676ae2541 : uiCopy.u_d676ae2541}
          disabled={pending || page === 0}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label={language === "en" ? "Next page" : uiCopy.u_48201dec5b}
          disabled={pending || page + 1 >= pages}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
