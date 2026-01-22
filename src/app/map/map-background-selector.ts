import {
  ChangeDetectionStrategy,
  Component,
  input,
  effect,
  signal,
  untracked,
  output,
  inject,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MapBackgroundComponent } from './map-background';

/**
 * Composant de sélection de fond de carte.
 * Il permet de basculer entre différents fonds de carte (ex: Satellite, Plan)
 * en affichant le fond actif et une liste d'options.
 */
@Component({
  selector: 'app-map-background-selector',
  templateUrl: './map-background-selector.html',
  styleUrl: './map-background-selector.css',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapBackgroundSelectorComponent {
  /** Reçoit les composants `app-map-background` */
  readonly backgrounds = input<readonly MapBackgroundComponent[]>([]);

  /** Événement émis lorsqu'un fond est sélectionné par l'utilisateur */
  readonly backgroundSelected = output<MapBackgroundComponent>();

  /** Signal stockant le fond de carte actuellement actif */
  protected readonly activeBackground = signal<MapBackgroundComponent | undefined>(undefined);

  /** Signal gérant l'état d'ouverture de la liste des options */
  protected readonly isOpen = signal(false);

  private readonly sanitizer = inject(DomSanitizer);

  /**
   * Retourne le contenu HTML sécurisé d'un élément SVG complet (outerHTML).
   * @param svg L'élément SVG à sécuriser
   */
  protected getSafeSvgOuterHTML(svg: SVGElement): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(svg.outerHTML);
  }

  constructor() {
    /**
     * Gère l'initialisation et la synchronisation des fonds de carte.
     * S'exécute à chaque fois que la liste des `backgrounds` change.
     */
    effect((onCleanup) => {
      const bgs = this.backgrounds();

      // Initialisation : sélectionne le premier fond disponible si aucun n'est actif
      if (bgs.length > 0 && !this.activeBackground()) {
        untracked(() => {
          this.selectBackground(bgs[0]);
        });
      }

      // S'abonne aux événements de sélection de chaque composant de fond de carte
      // (Cas où l'utilisateur cliquerait sur un bouton de fond projeté directement)
      const subscriptions = bgs.map((bg) =>
        bg.selected.subscribe((selectedBg) => {
          untracked(() => {
            this.selectBackground(selectedBg);
          });
        }),
      );

      // Désabonnement propre lors de la destruction de l'effet ou du changement de la liste
      onCleanup(() => {
        subscriptions.forEach((s) => s.unsubscribe());
      });
    });
  }

  /**
   * Alterne l'affichage de la liste des options de fond de carte.
   * Utilise le signal `isOpen` pour piloter la visibilité dans le template.
   */
  toggleSelector() {
    this.isOpen.update((open) => !open);
  }

  /**
   * Sélectionne un fond de carte et met à jour l'état local du sélecteur.
   * Cette méthode ferme également le menu et émet l'événement vers le parent.
   * @param bg Le composant de fond de carte à activer
   */
  selectBackground(bg: MapBackgroundComponent) {
    // Mise à jour de l'état local du sélecteur
    this.activeBackground.set(bg);
    this.isOpen.set(false);

    // Informe le parent de la sélection
    this.backgroundSelected.emit(bg);
  }
}
