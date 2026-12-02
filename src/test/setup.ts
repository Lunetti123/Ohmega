import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

// Os testes de página encadeiam várias consultas assíncronas (carregar, abrir modal, salvar). O limite
// padrão de 1 s das buscas `findBy` e do `waitFor` estoura quando a máquina está ocupada, como num CI.
configure({ asyncUtilTimeout: 4000 });
