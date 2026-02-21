import "./Hierarchy.css";
import { useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import HierarchyD3 from "./Hierarchy-d3";
import { setSelectedItems } from "../../redux/ItemInteractionSlice";

function HierarchyContainer({ firstLevel, secondLevel }) {
  const visData = useSelector((state) => state.dataSet);
  const selectedItems = useSelector(
    (state) => state.itemInteraction.selectedItems,
  );
  const dispatch = useDispatch();

  const divContainerRef = useRef(null);
  const hierarchyD3Ref = useRef(null);

  const getChartSize = function () {
    let width = divContainerRef.current?.offsetWidth || 600;
    let height = divContainerRef.current?.offsetHeight || 600;
    return { width, height };
  };

  // Initialisation du graphique
  useEffect(() => {
    const hierarchyD3 = new HierarchyD3(divContainerRef.current);
    hierarchyD3.create({ size: getChartSize() });
    hierarchyD3Ref.current = hierarchyD3;

    return () => {
      hierarchyD3Ref.current?.clear();
    };
  }, []);

  // Rendu de la hiérarchie et gestion du clic
  useEffect(() => {
    const handleOnClick = (itemData) => {
      if (itemData && itemData.index !== undefined) {
        dispatch(setSelectedItems([itemData]));
      }
    };

    const controllerMethods = { handleOnClick };
    const hierarchyD3 = hierarchyD3Ref.current;

    if (visData && visData.length > 0 && hierarchyD3) {
      hierarchyD3.renderHierarchy(
        visData,
        firstLevel,
        secondLevel,
        controllerMethods,
      );
    }
  }, [visData, firstLevel, secondLevel, dispatch]);

  // Synchronisation
  useEffect(() => {
    if (hierarchyD3Ref.current) {
      hierarchyD3Ref.current.highlightSelectedItems(selectedItems);
    }
  }, [selectedItems]);

  return (
    <div ref={divContainerRef} className="hierarchyDivContainer col2"></div>
  );
}

export default HierarchyContainer;
