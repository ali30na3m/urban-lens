describe('Tehran city explorer', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/streets/**/*.pbf').as('localStreetTile')
    cy.visit('/')
  })

  it('loads the bundled street map and city directory', () => {
    cy.viewport(1180, 600)
    cy.wait('@localStreetTile')
      .its('response.statusCode')
      .should('be.oneOf', [200, 304])
    cy.get('.pin').should('have.length', 16)
    cy.get('.map-canvas canvas').should('be.visible')
    cy.get('[aria-label="Tehran map"]', { timeout: 20000 }).should(
      'have.attr',
      'aria-busy',
      'false',
    )
    cy.screenshot('tehran-explorer', { capture: 'viewport' })
  })

  it('ignores unknown shared values and opens a valid city view', () => {
    cy.visit('/?lat=999&zoom=NaN&type=Missing&place=unknown')
    cy.get('.place-row').should('have.length', 16)
    cy.get('.detail').should('not.exist')
    cy.get('.coordinates').should('contain', '35.742')
  })

  it('uses one filtered set for the list and map pins', () => {
    cy.get('.place-row').should('have.length', 16)
    cy.get('.chips button').contains('Parks').click()
    cy.get('.place-row').should('have.length', 5)
    cy.get('.pin').should('have.length', 5)
    cy.get('.chips button').contains('Culture').click()
    cy.get('input[type="search"]').type('Amirabad')
    cy.get('.place-row').should('have.length', 2)
    cy.get('.pin').should('have.length', 2)
  })

  it('round trips a filtered selection, coordinates, zoom and basemap through a share link', () => {
    cy.get('input[type="search"]').type('Abbasabad')
    cy.contains('.place-row', 'National Library').click()
    cy.contains('button', 'Satellite').click()
    cy.get('[aria-label="Place details"]').should(
      'contain',
      'National Library of Iran',
    )
    cy.contains('button', 'Share view').click()
    cy.get('dialog input')
      .invoke('val')
      .then((link) => {
        expect(link).to.include('base=satellite')
        expect(link).to.include('zoom=13')
        expect(link).to.include('lat=')
        cy.visit(link)
      })
    cy.get('input[type="search"]').should('have.value', 'Abbasabad')
    cy.get('.pin.chosen').should(
      'have.attr',
      'aria-label',
      'Show National Library of Iran',
    )
    cy.contains('button', 'Satellite').should(
      'have.attr',
      'aria-pressed',
      'true',
    )
  })

  it('selects the same place from the map and handles empty results', () => {
    cy.get('.pin[aria-label="Show Azadi Tower"]').click()
    cy.contains('.place-row', 'Azadi Tower').should(
      'have.attr',
      'aria-pressed',
      'true',
    )
    cy.get('[aria-label="Close place details"]').click()
    cy.get('input[type="search"]').type('no matching district')
    cy.contains('No matching places').should('be.visible')
    cy.contains('button', 'Reset search and filters').click()
    cy.get('.place-row').should('have.length', 16)
  })

  it('preserves a selection between mobile views', () => {
    cy.viewport(390, 844)
    cy.contains('.place-row', 'Mellat Park').click()
    cy.get('nav').contains('button', 'Map').click()
    cy.get('.map-space').should('be.visible')
    cy.get('.detail').should('contain', 'Mellat Park')
    cy.get('.pin.chosen').should('have.attr', 'aria-label', 'Show Mellat Park')
    cy.get('nav').contains('button', 'List').click()
    cy.get('.directory').should('be.visible')
  })

  it('measures a distance and clears it', () => {
    cy.get('[aria-label="Measure on map"]').click()
    cy.get('.maplibregl-canvas').click(160, 210).click(250, 260)
    cy.get('.measure strong').should('contain', 'km')
    cy.get('.measure').contains('button', 'Finish').click()
    cy.get('.measure').contains('button', 'Finish').should('be.disabled')
    cy.get('[aria-label="Close measurement"]').click()
    cy.get('.measure').should('not.exist')
  })
})
