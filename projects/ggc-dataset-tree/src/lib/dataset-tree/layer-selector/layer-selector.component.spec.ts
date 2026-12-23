import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { CoreDatasetTreeService } from "../../core/core-dataset-tree.service";
import { GgcDatasetTreeModelCreateService } from "../../core/ggc-dataset-tree-model-create.service";
import { Dataset } from "../../model/theme/dataset.model";

import { LayerSelectorComponent } from "./layer-selector.component";
import { DatasetTreeWebservice } from "../../model/theme/dataset-tree-webservice.model";
import { provideZonelessChangeDetection } from "@angular/core";
import { DatasetTreeMapConnectService } from "../service/dataset-tree-map-connect.service";
import { of } from "rxjs";

describe("LayerSelectorComponent", () => {
  let fixture: ComponentFixture<LayerSelectorComponent>;
  let component: LayerSelectorComponent;
  const service: DatasetTreeWebservice = new DatasetTreeWebservice([]);

  beforeEach(() => {
    const datasetTreeMapConnectServiceSpy = {
      getLayerChangedObservable: vi
        .fn()
        .mockName("DatasetTreeMapConnectService.getLayerChangedObservable")
        .mockReturnValue(Promise.resolve(Promise.resolve(of())))
    };
    TestBed.configureTestingModule({
      imports: [LayerSelectorComponent],
      providers: [
        CoreDatasetTreeService,
        GgcDatasetTreeModelCreateService,
        provideZonelessChangeDetection(),
        {
          provide: DatasetTreeMapConnectService,
          useValue: datasetTreeMapConnectServiceSpy
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LayerSelectorComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput("hideTree", false);
    fixture.componentRef.setInput(
      "iconInfoUrl",
      "glyphicon glyphicon-info-sign"
    );

    fixture.detectChanges();
  });

  it("should be create", () => {
    expect(component).toBeTruthy();
  });

  describe("infoUrl", () => {
    it("when there is an infoUrl available there should be an icon to view the url", async () => {
      fixture.componentRef.setInput("datasets", [
        new Dataset("myDataset", [service], "infourl")
      ]);
      fixture.detectChanges();
      const element = fixture.debugElement.query(By.css(".info"));
      expect(element).toBeTruthy();
      expect(element.nativeElement.getAttribute("class")).toEqual(
        "ggc-dt-info glyphicon glyphicon-info-sign info"
      );
    });

    it("when there is no infoUrl available (empty string) there should not be an icon to view the url", () => {
      fixture.componentRef.setInput("datasets", [
        new Dataset("myDataset", [service], "")
      ]);
      fixture.detectChanges();
      const element = fixture.debugElement.query(By.css(".info"));
      expect(element).toBeNull();
      expect(element).toBeDefined();
    });

    it("when there is no infoUrl available (null) there should not be an icon to view the url", () => {
      fixture.componentRef.setInput("datasets", [
        new Dataset("myDataset", [service], null as unknown as string)
      ]);
      fixture.detectChanges();
      const element = fixture.debugElement.query(By.css(".info"));
      expect(element).toBeNull();
      expect(element).toBeDefined();
    });

    it("when there is no infoUrl available (undefined) there should not be an icon to view the url", () => {
      fixture.componentRef.setInput("datasets", [
        new Dataset("myDataset", [service], null as unknown as string)
      ]);
      fixture.detectChanges();
      const element = fixture.debugElement.query(By.css(".info"));
      expect(element).toBeFalsy();
      expect(element).toBeDefined();
    });
  });

  describe("aria-expanded", () => {
    it("should reflect dataset open state on collapse row", () => {
      const dataset = new Dataset("myDataset", [service], "", false);
      fixture.componentRef.setInput("datasets", [dataset]);
      fixture.detectChanges();

      let collapseRow = fixture.debugElement.query(
        By.css(".ggc-dt-btn-ls-collapse")
      );
      expect(collapseRow.attributes["aria-expanded"]).toBe("false");

      collapseRow.nativeElement.click();
      fixture.detectChanges();

      collapseRow = fixture.debugElement.query(
        By.css(".ggc-dt-btn-ls-collapse")
      );
      expect(collapseRow.attributes["aria-expanded"]).toBe("true");
    });
  });
});
