import {ChangeDetectionStrategy, Component, computed, input, signal} from '@angular/core';
import OSM from 'ol/source/OSM';
import TileLayer from 'ol/layer/Tile';
import XYZ from 'ol/source/XYZ';
import {TitleCasePipe} from '@angular/common';
import {select} from '@inquirer/prompts';


// Type de source de fond de carte
export type bgSource = 'osm' | 'xyz';

@Component({
  selector: 'app-map-background',
  template: `<button [id]="id()" [class.hidden]="!btnDisplayed()" (click)="selectLayer()">{{ name() | titlecase }}</button>`,
  styles: ['.hidden {display: none;}'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TitleCasePipe
  ]
})
export class MapBackgroundComponent {
  // Propriétés de configuration du fond de carte
  readonly source = input.required<bgSource>();
  readonly url = input<string>('');
  readonly attributions = input<string>('');
  readonly name = input.required<string>();

  // Visibilité du bouton associé à la couche de fond de carte
  protected readonly btnDisplayed = signal(false);

  // Propriété calculée pour la couche de fond de carte
  // On crée le layer OpenLayers
  readonly layer = computed(() =>{
    let layer:TileLayer | undefined = undefined
    switch (this.source()) {
      case 'osm':
        layer = this.#getOSMLayer();
        break;
      case 'xyz':
        layer = this.#getXYZLayer();
        break;
      default:
        layer = this.#getOSMLayer();
    }

    layer.set('id', `bg-${this.name()}`)
    return layer;
  })

  readonly id = computed(() => this.name()?`bg-${this.name()}`:'');

  /**
   * Afficher le calque de fond de carte.
   */
  showLayer() {
    this.layer()?.setVisible(true);
    // On rend le bouton invisible
    this.btnDisplayed.set(false);
  }

  /**
   * Masquer le calque de fond de carte.
   */
  hideLayer() {
    this.layer()?.setVisible(false);
    // On rend le bouton visible
    this.btnDisplayed.set(true);
  }

  /**
   * Génération d'une couche XYZ pour le fond de carte.
   * @private
   */
  #getXYZLayer() {
    return new TileLayer({
      source: new XYZ({
        url: this.url(),
        attributions: this.attributions(),
      }),
      visible: false,
    });
  }

  /**
   * Génération d'une couche OSM pour le fond de carte.
   * @private
   */
  #getOSMLayer() {
    return new TileLayer({
      source: new OSM(),
      visible: false,
    });
  }

  protected readonly select = select;

  // TODO
  protected selectLayer() {
    if(this.layer()) {
      this.layer()?.setVisible(true);
    }
  }
}
